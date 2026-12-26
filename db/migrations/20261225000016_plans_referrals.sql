-- باقة الطلبات غير المحدودة (40$ شهرياً) وعمولة الإحالة 20%

-- migrate:up
CREATE TABLE plans (
  key       text PRIMARY KEY,
  price_usd numeric(10,2) NOT NULL CHECK (price_usd > 0),
  is_active boolean NOT NULL DEFAULT true
);
INSERT INTO plans (key, price_usd) VALUES ('unlimited', 40);

-- سعر الصرف يحدده الأدمن، والاشتراك متوقف حتى يُحدد
ALTER TABLE pricing_rules ADD COLUMN usd_egp_rate numeric(10,4) CHECK (usd_egp_rate > 0);
ALTER TABLE pricing_rules ADD COLUMN referral_rate numeric(5,4) NOT NULL DEFAULT 0.20
  CHECK (referral_rate BETWEEN 0 AND 1);

CREATE TABLE subscriptions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id   uuid NOT NULL REFERENCES merchants(id),
  plan_key      text NOT NULL REFERENCES plans(key),
  price_usd     numeric(10,2) NOT NULL,
  exchange_rate numeric(10,4) NOT NULL,
  amount_egp    numeric(14,3) NOT NULL,
  starts_at     timestamptz NOT NULL,
  ends_at       timestamptz NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX subscriptions_merchant_idx ON subscriptions (merchant_id, ends_at DESC);

ALTER TABLE merchants ADD COLUMN referral_code text NOT NULL
  DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
ALTER TABLE merchants ADD COLUMN referred_by uuid REFERENCES merchants(id);
ALTER TABLE merchants ADD CONSTRAINT merchants_referral_code_uq UNIQUE (referral_code);
ALTER TABLE merchants ADD CONSTRAINT merchants_not_self_referred CHECK (referred_by <> id);
CREATE INDEX merchants_referred_by_idx ON merchants (referred_by);

-- يثبت عند التسجيل، وبذلك لا تتكون حلقات إحالة
CREATE FUNCTION app.lock_referral() RETURNS trigger LANGUAGE plpgsql AS
$$
BEGIN
  IF NEW.referred_by IS DISTINCT FROM OLD.referred_by OR NEW.referral_code <> OLD.referral_code THEN
    RAISE EXCEPTION 'referral fields are immutable' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER merchants_lock_referral BEFORE UPDATE OF referred_by, referral_code ON merchants
  FOR EACH ROW EXECUTE FUNCTION app.lock_referral();

ALTER TABLE wallet_transactions DROP CONSTRAINT wallet_transactions_reference_type_check;
ALTER TABLE wallet_transactions ADD CONSTRAINT wallet_transactions_reference_type_check
  CHECK (reference_type IN ('order', 'topup', 'subscription', 'referral'));

-- العمولة تُصرف حين لا يكون التاجر المُحال مديناً (المبلغ حُصّل فعلاً)
CREATE TABLE referral_commissions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id    uuid NOT NULL REFERENCES merchants(id),
  referred_id    uuid NOT NULL REFERENCES merchants(id),
  transaction_id bigint NOT NULL UNIQUE REFERENCES wallet_transactions(id),
  amount         numeric(14,3) NOT NULL CHECK (amount > 0),
  paid_at        timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX referral_commissions_referrer_idx ON referral_commissions (referrer_id, created_at DESC);
CREATE INDEX referral_commissions_pending_idx ON referral_commissions (referred_id) WHERE paid_at IS NULL;

CREATE FUNCTION app.settle_referrals(p_merchant uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  c record;
  new_balance numeric;
BEGIN
  IF (SELECT balance FROM wallets WHERE merchant_id = p_merchant) < 0 THEN RETURN; END IF;
  FOR c IN SELECT id, referrer_id, amount FROM referral_commissions
           WHERE referred_id = p_merchant AND paid_at IS NULL FOR UPDATE
  LOOP
    UPDATE referral_commissions SET paid_at = now() WHERE id = c.id;
    INSERT INTO wallets (merchant_id) VALUES (c.referrer_id) ON CONFLICT DO NOTHING;
    UPDATE wallets SET balance = balance + c.amount, updated_at = now()
    WHERE merchant_id = c.referrer_id RETURNING balance INTO new_balance;
    INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
    VALUES (c.referrer_id, 'credit', c.amount, new_balance, 'referral', c.id);
    PERFORM app.unlock_orders(c.referrer_id);
  END LOOP;
END $$;

CREATE FUNCTION app.record_referral() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  v_referrer uuid;
  v_amount numeric(14,3);
BEGIN
  SELECT referred_by INTO v_referrer FROM merchants WHERE id = NEW.merchant_id;
  v_amount := round(NEW.amount * COALESCE((SELECT referral_rate FROM pricing_rules WHERE is_active), 0), 3);
  IF v_referrer IS NOT NULL AND v_amount > 0 THEN
    INSERT INTO referral_commissions (referrer_id, referred_id, transaction_id, amount)
    VALUES (v_referrer, NEW.merchant_id, NEW.id, v_amount);
    PERFORM app.settle_referrals(NEW.merchant_id);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER wallet_transactions_referral AFTER INSERT ON wallet_transactions
  FOR EACH ROW WHEN (NEW.type = 'debit') EXECUTE FUNCTION app.record_referral();

CREATE FUNCTION app.settle_on_balance() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ BEGIN PERFORM app.settle_referrals(NEW.merchant_id); RETURN NULL; END $$;
CREATE TRIGGER wallets_settle_referrals AFTER UPDATE OF balance ON wallets
  FOR EACH ROW WHEN (NEW.balance >= 0 AND NEW.balance > OLD.balance)
  EXECUTE FUNCTION app.settle_on_balance();

CREATE FUNCTION app.has_unlimited(p_merchant uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT EXISTS (SELECT 1 FROM subscriptions
                  WHERE merchant_id = p_merchant AND starts_at <= now() AND ends_at > now()) $$;

-- الاشتراك يُدفع من رصيد موجب، ولا يدخل في حد الدين. التجديد المبكر يمدد المدة
CREATE FUNCTION app.subscribe(p_plan text) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  m uuid := app.current_merchant_id();
  v_price numeric;
  v_rate numeric;
  v_amount numeric(14,3);
  v_balance numeric;
  v_start timestamptz;
  v_id uuid;
BEGIN
  SELECT price_usd INTO v_price FROM plans WHERE key = p_plan AND is_active;
  SELECT usd_egp_rate INTO v_rate FROM pricing_rules WHERE is_active;
  IF m IS NULL OR v_price IS NULL OR v_rate IS NULL THEN
    RAISE EXCEPTION 'subscription unavailable' USING ERRCODE = 'object_not_in_prerequisite_state';
  END IF;
  v_amount := round(v_price * v_rate, 3);

  INSERT INTO wallets (merchant_id) VALUES (m) ON CONFLICT DO NOTHING;
  SELECT balance INTO v_balance FROM wallets WHERE merchant_id = m FOR UPDATE;
  IF v_balance < v_amount THEN
    RAISE EXCEPTION 'insufficient balance' USING ERRCODE = 'check_violation';
  END IF;

  SELECT GREATEST(now(), max(ends_at)) INTO v_start FROM subscriptions WHERE merchant_id = m;
  INSERT INTO subscriptions (merchant_id, plan_key, price_usd, exchange_rate, amount_egp, starts_at, ends_at)
  VALUES (m, p_plan, v_price, v_rate, v_amount, v_start, v_start + interval '1 month')
  RETURNING id INTO v_id;

  UPDATE wallets SET balance = balance - v_amount, updated_at = now()
  WHERE merchant_id = m RETURNING balance INTO v_balance;
  INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
  VALUES (m, 'debit', v_amount, v_balance, 'subscription', v_id);
  RETURN v_id;
END $$;

CREATE OR REPLACE FUNCTION app.charge_order() RETURNS trigger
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
  IF app.has_unlimited(v_merchant) THEN RETURN NEW; END IF;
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

REVOKE ALL ON FUNCTION app.settle_referrals(uuid), app.has_unlimited(uuid), app.subscribe(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.subscribe(text) TO app_user;
GRANT SELECT ON plans, subscriptions, referral_commissions TO app_user;
GRANT INSERT, UPDATE ON plans TO app_admin;

ALTER TABLE subscriptions        ENABLE ROW LEVEL SECURITY;
ALTER TABLE referral_commissions ENABLE ROW LEVEL SECURITY;
CREATE POLICY subscriptions_merchant ON subscriptions FOR SELECT
  USING (merchant_id = app.current_merchant_id());
CREATE POLICY commissions_referrer ON referral_commissions FOR SELECT
  USING (referrer_id = app.current_merchant_id());
CREATE POLICY subscriptions_admin ON subscriptions FOR SELECT TO app_admin USING (true);
CREATE POLICY commissions_admin ON referral_commissions FOR SELECT TO app_admin USING (true);

-- migrate:down
CREATE OR REPLACE FUNCTION app.charge_order() RETURNS trigger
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
DROP TRIGGER wallets_settle_referrals ON wallets;
DROP TRIGGER wallet_transactions_referral ON wallet_transactions;
DROP TRIGGER merchants_lock_referral ON merchants;
DROP FUNCTION app.settle_on_balance();
DROP FUNCTION app.record_referral();
DROP FUNCTION app.settle_referrals(uuid);
DROP FUNCTION app.lock_referral();
DROP FUNCTION app.subscribe(text);
DROP FUNCTION app.has_unlimited(uuid);
DROP TABLE referral_commissions, subscriptions, plans;
DELETE FROM wallet_transactions WHERE reference_type IN ('subscription', 'referral');
ALTER TABLE wallet_transactions DROP CONSTRAINT wallet_transactions_reference_type_check;
ALTER TABLE wallet_transactions ADD CONSTRAINT wallet_transactions_reference_type_check
  CHECK (reference_type IN ('order', 'topup'));
ALTER TABLE merchants DROP COLUMN referred_by;
ALTER TABLE merchants DROP COLUMN referral_code;
ALTER TABLE pricing_rules DROP COLUMN usd_egp_rate;
ALTER TABLE pricing_rules DROP COLUMN referral_rate;
