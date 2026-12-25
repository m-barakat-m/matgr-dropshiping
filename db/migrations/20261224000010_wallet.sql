-- المرحلة 5: التسعير والمحفظة وطلبات الشحن والحجب (docs/10-pricing-orders.md)

-- migrate:up
CREATE TABLE pricing_rules (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  free_orders_per_month integer NOT NULL CHECK (free_orders_per_month >= 0),
  extra_order_price     numeric(14,3) NOT NULL CHECK (extra_order_price >= 0),
  currency              char(3) NOT NULL DEFAULT 'EGP',
  is_active             boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX pricing_rules_active_uq ON pricing_rules (is_active) WHERE is_active;
INSERT INTO pricing_rules (free_orders_per_month, extra_order_price) VALUES (100, 1);

-- الرصيد قد يكون سالباً، والحد يُفحص عند الخصم فقط
CREATE TABLE wallets (
  merchant_id  uuid PRIMARY KEY REFERENCES merchants(id),
  balance      numeric(14,3) NOT NULL DEFAULT 0,
  credit_limit numeric(14,3) NOT NULL DEFAULT 100 CHECK (credit_limit >= 0),
  currency     char(3) NOT NULL DEFAULT 'EGP',
  updated_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE wallet_transactions (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  merchant_id    uuid NOT NULL REFERENCES wallets(merchant_id),
  type           text NOT NULL CHECK (type IN ('credit', 'debit')),
  amount         numeric(14,3) NOT NULL CHECK (amount > 0),
  balance_after  numeric(14,3) NOT NULL,
  reference_type text NOT NULL CHECK (reference_type IN ('order', 'topup')),
  reference_id   uuid NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (reference_type, reference_id, type)
);
CREATE INDEX wallet_transactions_merchant_idx ON wallet_transactions (merchant_id, created_at DESC);

CREATE TABLE topup_methods (
  key       text PRIMARY KEY CHECK (key ~ '^[a-z_]+$'),
  is_active boolean NOT NULL DEFAULT true
);
INSERT INTO topup_methods (key) VALUES ('vodafone_cash'), ('instapay');

CREATE TABLE wallet_topup_requests (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id       uuid NOT NULL REFERENCES merchants(id),
  method            text NOT NULL REFERENCES topup_methods(key),
  amount            numeric(14,3) NOT NULL CHECK (amount > 0),
  sender_name       text NOT NULL,
  sender_phone      text NOT NULL,
  receipt_image_url text NOT NULL,
  status            text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by       uuid REFERENCES users(id),
  reviewed_at       timestamptz,
  rejection_reason  text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  CHECK (status <> 'rejected' OR rejection_reason IS NOT NULL)
);
CREATE INDEX topup_requests_merchant_idx ON wallet_topup_requests (merchant_id, created_at DESC);
CREATE INDEX topup_requests_pending_idx ON wallet_topup_requests (created_at) WHERE status = 'pending';
CREATE INDEX orders_locked_idx ON orders (store_id, created_at) WHERE is_locked;

CREATE FUNCTION app.try_debit(p_merchant uuid, p_amount numeric, p_order uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE new_balance numeric;
BEGIN
  INSERT INTO wallets (merchant_id) VALUES (p_merchant) ON CONFLICT DO NOTHING;
  UPDATE wallets SET balance = balance - p_amount, updated_at = now()
  WHERE merchant_id = p_merchant AND balance - p_amount >= -credit_limit
  RETURNING balance INTO new_balance;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
  VALUES (p_merchant, 'debit', p_amount, new_balance, 'order', p_order);
  RETURN true;
END $$;

-- يعمل بعد orders_prepare (ترتيب أبجدي) فيكون العدّاد محدثاً
CREATE FUNCTION app.charge_order() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  local_now timestamp := now() AT TIME ZONE 'Africa/Cairo';
  v_merchant uuid;
  v_count integer;
  v_free integer;
  v_price numeric;
BEGIN
  SELECT merchant_id INTO v_merchant FROM stores WHERE id = NEW.store_id;
  SELECT free_orders_per_month, extra_order_price INTO v_free, v_price FROM pricing_rules WHERE is_active;
  SELECT count INTO v_count FROM monthly_order_counters
  WHERE merchant_id = v_merchant
    AND year = extract(year FROM local_now) AND month = extract(month FROM local_now);

  IF v_price > 0 AND v_count > v_free AND NOT app.try_debit(v_merchant, v_price, NEW.id) THEN
    NEW.is_locked := true;
    NEW.locked_at := now();
    INSERT INTO outbox_events (type, store_id, payload)
    VALUES ('order.locked', NEW.store_id, jsonb_build_object('orderId', NEW.id));
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_prepare_charge BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION app.charge_order();

-- فك الحجب: الأقدم أولاً ما دام الرصيد وحد الدين يغطيان
CREATE FUNCTION app.unlock_orders(p_merchant uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  o record;
  v_price numeric;
  unlocked integer := 0;
BEGIN
  SELECT extra_order_price INTO v_price FROM pricing_rules WHERE is_active;
  FOR o IN
    SELECT ord.id FROM orders ord JOIN stores s ON s.id = ord.store_id
    WHERE s.merchant_id = p_merchant AND ord.is_locked
    ORDER BY ord.created_at, ord.order_number
    FOR UPDATE OF ord
  LOOP
    IF COALESCE(v_price, 0) > 0 AND NOT app.try_debit(p_merchant, v_price, o.id) THEN
      EXIT;
    END IF;
    UPDATE orders SET is_locked = false, locked_at = NULL WHERE id = o.id;
    unlocked := unlocked + 1;
  END LOOP;
  RETURN unlocked;
END $$;

CREATE FUNCTION app.review_topup(p_request uuid, p_approve boolean, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  r record;
  new_balance numeric;
  v_status text := CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END;
BEGIN
  UPDATE wallet_topup_requests
  SET status = v_status, reviewed_by = app.current_user_id(), reviewed_at = now(), rejection_reason = p_reason
  WHERE id = p_request AND status = 'pending'
  RETURNING merchant_id, amount INTO r;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'topup request is not pending' USING ERRCODE = 'object_not_in_prerequisite_state';
  END IF;

  IF p_approve THEN
    INSERT INTO wallets (merchant_id) VALUES (r.merchant_id) ON CONFLICT DO NOTHING;
    UPDATE wallets SET balance = balance + r.amount, updated_at = now()
    WHERE merchant_id = r.merchant_id RETURNING balance INTO new_balance;
    INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
    VALUES (r.merchant_id, 'credit', r.amount, new_balance, 'topup', p_request);
    PERFORM app.unlock_orders(r.merchant_id);
  END IF;

  INSERT INTO audit_logs (actor_id, actor_type, action, target_type, target_id, metadata)
  VALUES (app.current_user_id(), 'platform_admin', 'topup.' || v_status, 'topup_request', p_request,
          jsonb_build_object('reason', p_reason));
  INSERT INTO outbox_events (type, actor_id, payload)
  VALUES ('wallet.topup_' || v_status, app.current_user_id(), jsonb_build_object('requestId', p_request));
END $$;

CREATE FUNCTION app.set_credit_limit(p_merchant uuid, p_limit numeric, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
BEGIN
  INSERT INTO wallets (merchant_id, credit_limit) VALUES (p_merchant, p_limit)
  ON CONFLICT (merchant_id) DO UPDATE SET credit_limit = p_limit, updated_at = now();
  INSERT INTO audit_logs (actor_id, actor_type, action, target_type, target_id, metadata)
  VALUES (app.current_user_id(), 'platform_admin', 'wallet.credit_limit', 'merchant', p_merchant,
          jsonb_build_object('creditLimit', p_limit, 'reason', p_reason));
  PERFORM app.unlock_orders(p_merchant);
END $$;

REVOKE ALL ON FUNCTION app.try_debit(uuid, numeric, uuid), app.unlock_orders(uuid),
  app.review_topup(uuid, boolean, text), app.set_credit_limit(uuid, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.review_topup(uuid, boolean, text), app.set_credit_limit(uuid, numeric, text)
  TO app_admin;

GRANT SELECT ON pricing_rules, topup_methods, wallets, wallet_transactions, wallet_topup_requests TO app_user;
GRANT INSERT (merchant_id, method, amount, sender_name, sender_phone, receipt_image_url)
  ON wallet_topup_requests TO app_user;
GRANT INSERT, UPDATE ON pricing_rules, topup_methods TO app_admin;

ALTER TABLE wallets               ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_topup_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY wallets_merchant ON wallets FOR SELECT USING (merchant_id = app.current_merchant_id());
CREATE POLICY wallet_tx_merchant ON wallet_transactions FOR SELECT
  USING (merchant_id = app.current_merchant_id());
CREATE POLICY topups_select ON wallet_topup_requests FOR SELECT
  USING (merchant_id = app.current_merchant_id());
CREATE POLICY topups_insert ON wallet_topup_requests FOR INSERT
  WITH CHECK (merchant_id = app.current_merchant_id());
CREATE POLICY wallets_admin ON wallets FOR SELECT TO app_admin USING (true);
CREATE POLICY wallet_tx_admin ON wallet_transactions FOR SELECT TO app_admin USING (true);
CREATE POLICY topups_admin ON wallet_topup_requests FOR SELECT TO app_admin USING (true);

-- migrate:down
DROP TRIGGER orders_prepare_charge ON orders;
DROP FUNCTION app.charge_order();
DROP FUNCTION app.set_credit_limit(uuid, numeric, text);
DROP FUNCTION app.review_topup(uuid, boolean, text);
DROP FUNCTION app.unlock_orders(uuid);
DROP FUNCTION app.try_debit(uuid, numeric, uuid);
DROP INDEX orders_locked_idx;
DROP TABLE wallet_topup_requests, topup_methods, wallet_transactions, wallets, pricing_rules;
