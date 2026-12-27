-- فئات حد الدين حسب شحن الشهر السابق (يحدد حدودها الأدمن ومجلس الإدارة)

-- migrate:up
ALTER TABLE pricing_rules ADD COLUMN default_credit_limit numeric(14,3) NOT NULL DEFAULT 100
  CHECK (default_credit_limit >= 0);

-- الفئة تبدأ من min_topup وتنتهي قبل بداية التالية، والأخيرة تشمل كل ما فوقها
CREATE TABLE credit_tiers (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  min_topup    numeric(14,3) NOT NULL UNIQUE CHECK (min_topup >= 0),
  credit_limit numeric(14,3) CHECK (credit_limit >= 0),  -- NULL: لم يُحدد بعد
  updated_at   timestamptz NOT NULL DEFAULT now()
);
INSERT INTO credit_tiers (min_topup) VALUES (100), (201), (301), (501), (701);

ALTER TABLE wallets ADD COLUMN limit_override boolean NOT NULL DEFAULT false;
ALTER TABLE wallets ADD COLUMN tier_month date;
UPDATE wallets SET limit_override = true WHERE credit_limit <> 100;

CREATE FUNCTION app.refresh_credit_limit(p_merchant uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  v_month date := date_trunc('month', now() AT TIME ZONE 'Africa/Cairo')::date;
  v_total numeric;
  v_limit numeric;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM wallets WHERE merchant_id = p_merchant
                 AND NOT limit_override AND tier_month IS DISTINCT FROM v_month) THEN
    RETURN;
  END IF;
  SELECT COALESCE(sum(amount), 0) INTO v_total FROM wallet_topup_requests
  WHERE merchant_id = p_merchant AND status = 'approved'
    AND reviewed_at AT TIME ZONE 'Africa/Cairo' >= v_month - interval '1 month'
    AND reviewed_at AT TIME ZONE 'Africa/Cairo' < v_month;
  SELECT credit_limit INTO v_limit FROM credit_tiers
  WHERE min_topup <= v_total ORDER BY min_topup DESC LIMIT 1;
  UPDATE wallets
  SET credit_limit = COALESCE(v_limit, (SELECT default_credit_limit FROM pricing_rules WHERE is_active), 100),
      tier_month = v_month, updated_at = now()
  WHERE merchant_id = p_merchant;
END $$;

-- لتحديث الحد المعروض أول الشهر
CREATE FUNCTION app.refresh_my_credit_limit() RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT app.refresh_credit_limit(app.current_merchant_id()) $$;

CREATE OR REPLACE FUNCTION app.try_debit(p_merchant uuid, p_amount numeric, p_order uuid) RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE new_balance numeric;
BEGIN
  INSERT INTO wallets (merchant_id) VALUES (p_merchant) ON CONFLICT DO NOTHING;
  PERFORM app.refresh_credit_limit(p_merchant);
  UPDATE wallets SET balance = balance - p_amount, updated_at = now()
  WHERE merchant_id = p_merchant AND balance - p_amount >= -credit_limit
  RETURNING balance INTO new_balance;
  IF NOT FOUND THEN RETURN false; END IF;
  INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
  VALUES (p_merchant, 'debit', p_amount, new_balance, 'order', p_order);
  RETURN true;
END $$;

-- p_limit = NULL يعيد التاجر إلى حد فئته
CREATE OR REPLACE FUNCTION app.set_credit_limit(p_merchant uuid, p_limit numeric, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
BEGIN
  INSERT INTO wallets (merchant_id) VALUES (p_merchant) ON CONFLICT DO NOTHING;
  UPDATE wallets
  SET limit_override = (p_limit IS NOT NULL), credit_limit = COALESCE(p_limit, credit_limit),
      tier_month = NULL, updated_at = now()
  WHERE merchant_id = p_merchant;
  PERFORM app.refresh_credit_limit(p_merchant);
  INSERT INTO audit_logs (actor_id, actor_type, action, target_type, target_id, metadata)
  VALUES (app.current_user_id(), 'platform_admin', 'wallet.credit_limit', 'merchant', p_merchant,
          jsonb_build_object('creditLimit', p_limit, 'reason', p_reason));
  PERFORM app.unlock_orders(p_merchant);
END $$;

CREATE FUNCTION app.save_credit_tier(p_min_topup numeric, p_limit numeric, p_reason text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  v_tier uuid;
  m uuid;
BEGIN
  INSERT INTO credit_tiers (min_topup, credit_limit) VALUES (p_min_topup, p_limit)
  ON CONFLICT (min_topup) DO UPDATE SET credit_limit = p_limit, updated_at = now()
  RETURNING id INTO v_tier;
  INSERT INTO audit_logs (actor_id, actor_type, action, target_type, target_id, metadata)
  VALUES (app.current_user_id(), 'platform_admin', 'wallet.credit_tier', 'credit_tier', v_tier,
          jsonb_build_object('minTopup', p_min_topup, 'creditLimit', p_limit, 'reason', p_reason));
  UPDATE wallets SET tier_month = NULL WHERE NOT limit_override;
  FOR m IN SELECT merchant_id FROM wallets WHERE NOT limit_override LOOP
    PERFORM app.refresh_credit_limit(m);
    PERFORM app.unlock_orders(m);
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION app.refresh_credit_limit(uuid), app.refresh_my_credit_limit(),
  app.save_credit_tier(numeric, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.refresh_my_credit_limit() TO app_user;
GRANT EXECUTE ON FUNCTION app.save_credit_tier(numeric, numeric, text) TO app_admin;
GRANT SELECT ON credit_tiers TO app_user;

-- migrate:down
CREATE OR REPLACE FUNCTION app.try_debit(p_merchant uuid, p_amount numeric, p_order uuid) RETURNS boolean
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

CREATE OR REPLACE FUNCTION app.set_credit_limit(p_merchant uuid, p_limit numeric, p_reason text) RETURNS void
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

DROP FUNCTION app.save_credit_tier(numeric, numeric, text);
DROP FUNCTION app.refresh_my_credit_limit();
DROP FUNCTION app.refresh_credit_limit(uuid);
DROP TABLE credit_tiers;
ALTER TABLE wallets DROP COLUMN limit_override;
ALTER TABLE wallets DROP COLUMN tier_month;
ALTER TABLE pricing_rules DROP COLUMN default_credit_limit;
