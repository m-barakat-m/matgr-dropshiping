-- سوق القوالب: رفع من التاجر، موافقة الأدمن، مجاني أو مدفوع

-- migrate:up
ALTER TABLE themes ADD COLUMN owner_merchant_id uuid REFERENCES merchants(id);  -- NULL = قالب المنصة
ALTER TABLE themes ADD COLUMN status text NOT NULL DEFAULT 'approved'
  CHECK (status IN ('pending', 'approved', 'rejected'));
ALTER TABLE themes ADD COLUMN price_egp numeric(14,3) NOT NULL DEFAULT 0 CHECK (price_egp >= 0);
ALTER TABLE themes ADD COLUMN definition jsonb NOT NULL DEFAULT '{}';
ALTER TABLE themes ADD COLUMN rejection_reason text;
INSERT INTO themes (slug) VALUES ('atelier'), ('volt'), ('bloom') ON CONFLICT (slug) DO NOTHING;

CREATE TABLE theme_purchases (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id uuid NOT NULL REFERENCES merchants(id),
  theme_id    uuid NOT NULL REFERENCES themes(id),
  amount_egp  numeric(14,3) NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (merchant_id, theme_id)
);

ALTER TABLE wallet_transactions DROP CONSTRAINT wallet_transactions_reference_type_check;
ALTER TABLE wallet_transactions ADD CONSTRAINT wallet_transactions_reference_type_check
  CHECK (reference_type IN ('order', 'topup', 'subscription', 'referral', 'theme'));
DROP TRIGGER wallet_transactions_referral ON wallet_transactions;
CREATE TRIGGER wallet_transactions_referral AFTER INSERT ON wallet_transactions
  FOR EACH ROW WHEN (NEW.type = 'debit' AND NEW.reference_type IN ('order', 'subscription', 'theme'))
  EXECUTE FUNCTION app.record_referral();

-- القالب بيانات فقط: ألوان hex وتخطيطات من قائمة، بلا كود
CREATE FUNCTION app.submit_theme(p_slug text, p_definition jsonb) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  m uuid := app.current_merchant_id();
  v_mode text;
  v_key text;
  v_tokens jsonb := '{}';
  v_colors jsonb;
  v_id uuid;
BEGIN
  IF m IS NULL OR p_slug !~ '^[a-z0-9-]{3,40}$'
     OR COALESCE(p_definition #>> '{layout,nav}', '') NOT IN ('centered', 'sidebar', 'pill')
     OR COALESCE(p_definition #>> '{layout,hero}', '') NOT IN ('editorial', 'bento', 'split')
     OR COALESCE(p_definition #>> '{layout,card}', '') NOT IN ('portrait', 'dense', 'soft') THEN
    RAISE EXCEPTION 'invalid theme' USING ERRCODE = 'check_violation';
  END IF;
  FOREACH v_mode IN ARRAY ARRAY['light', 'dark'] LOOP
    v_colors := '{}';
    FOREACH v_key IN ARRAY ARRAY['bg', 'surface', 'text', 'text-muted', 'primary', 'on-primary', 'border'] LOOP
      IF COALESCE(p_definition #>> ARRAY['tokens', v_mode, v_key], '') !~ '^#[0-9a-fA-F]{6}$' THEN
        RAISE EXCEPTION 'invalid color %.%', v_mode, v_key USING ERRCODE = 'check_violation';
      END IF;
      v_colors := v_colors || jsonb_build_object(v_key, p_definition #>> ARRAY['tokens', v_mode, v_key]);
    END LOOP;
    v_tokens := v_tokens || jsonb_build_object(v_mode, v_colors);
  END LOOP;

  -- القالب المعتمد لا يُعدَّل، حتى لا يتغير دون مراجعة
  INSERT INTO themes (slug, owner_merchant_id, status, definition)
  VALUES (p_slug, m, 'pending', jsonb_build_object('tokens', v_tokens, 'layout', jsonb_build_object(
    'nav', p_definition #>> '{layout,nav}', 'hero', p_definition #>> '{layout,hero}',
    'card', p_definition #>> '{layout,card}')))
  ON CONFLICT (slug) DO UPDATE SET definition = EXCLUDED.definition, status = 'pending', rejection_reason = NULL
    WHERE themes.owner_merchant_id = m AND themes.status <> 'approved'
  RETURNING id INTO v_id;
  IF v_id IS NULL THEN
    RAISE EXCEPTION 'slug not available' USING ERRCODE = 'unique_violation';
  END IF;
  RETURN v_id;
END $$;

-- للمراجعة، ولتغيير السعر لاحقاً
CREATE FUNCTION app.review_theme(p_theme uuid, p_approve boolean, p_price numeric, p_reason text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
BEGIN
  IF NOT p_approve AND p_reason IS NULL THEN
    RAISE EXCEPTION 'rejection needs a reason' USING ERRCODE = 'check_violation';
  END IF;
  UPDATE themes SET status = CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,
                    price_egp = p_price, rejection_reason = p_reason
  WHERE id = p_theme;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'theme not found' USING ERRCODE = 'no_data_found';
  END IF;
  INSERT INTO audit_logs (actor_id, actor_type, action, target_type, target_id, metadata)
  VALUES (app.current_user_id(), 'platform_admin', 'theme.review', 'theme', p_theme,
          jsonb_build_object('approved', p_approve, 'price', p_price, 'reason', p_reason));
END $$;

-- من رصيد موجب فقط، مثل الاشتراك
CREATE FUNCTION app.purchase_theme(p_theme uuid) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  m uuid := app.current_merchant_id();
  v_price numeric;
  v_balance numeric;
  v_id uuid;
BEGIN
  SELECT price_egp INTO v_price FROM themes
  WHERE id = p_theme AND status = 'approved' AND is_active AND price_egp > 0
    AND owner_merchant_id IS DISTINCT FROM m;
  IF m IS NULL OR v_price IS NULL THEN
    RAISE EXCEPTION 'theme not for sale' USING ERRCODE = 'object_not_in_prerequisite_state';
  END IF;
  INSERT INTO theme_purchases (merchant_id, theme_id, amount_egp) VALUES (m, p_theme, v_price)
  RETURNING id INTO v_id;
  INSERT INTO wallets (merchant_id) VALUES (m) ON CONFLICT DO NOTHING;
  UPDATE wallets SET balance = balance - v_price, updated_at = now()
  WHERE merchant_id = m AND balance >= v_price RETURNING balance INTO v_balance;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'insufficient balance' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
  VALUES (m, 'debit', v_price, v_balance, 'theme', v_id);
  RETURN v_id;
END $$;

CREATE FUNCTION app.check_theme_access() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM themes t JOIN stores s ON s.id = NEW.store_id
    WHERE t.id = NEW.theme_id AND t.status = 'approved' AND t.is_active
      AND (t.price_egp = 0 OR t.owner_merchant_id = s.merchant_id OR EXISTS (
        SELECT 1 FROM theme_purchases p WHERE p.theme_id = t.id AND p.merchant_id = s.merchant_id))
  ) THEN
    RAISE EXCEPTION 'theme not available for this store' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER store_theme_access BEFORE INSERT OR UPDATE OF theme_id ON store_theme_config
  FOR EACH ROW EXECUTE FUNCTION app.check_theme_access();

REVOKE ALL ON FUNCTION app.submit_theme(text, jsonb), app.purchase_theme(uuid),
  app.review_theme(uuid, boolean, numeric, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.submit_theme(text, jsonb), app.purchase_theme(uuid) TO app_user;
GRANT EXECUTE ON FUNCTION app.review_theme(uuid, boolean, numeric, text) TO app_admin;
GRANT SELECT ON theme_purchases TO app_user;

ALTER TABLE themes ENABLE ROW LEVEL SECURITY;
ALTER TABLE theme_purchases ENABLE ROW LEVEL SECURITY;
CREATE POLICY themes_visible ON themes FOR SELECT
  USING (status = 'approved' OR owner_merchant_id = app.current_merchant_id());
CREATE POLICY themes_admin ON themes TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY theme_purchases_merchant ON theme_purchases FOR SELECT
  USING (merchant_id = app.current_merchant_id());
CREATE POLICY theme_purchases_admin ON theme_purchases FOR SELECT TO app_admin USING (true);

-- migrate:down
DROP TRIGGER store_theme_access ON store_theme_config;
DROP FUNCTION app.check_theme_access();
DROP FUNCTION app.purchase_theme(uuid);
DROP FUNCTION app.review_theme(uuid, boolean, numeric, text);
DROP FUNCTION app.submit_theme(text, jsonb);
DROP POLICY themes_visible ON themes;
DROP POLICY themes_admin ON themes;
ALTER TABLE themes DISABLE ROW LEVEL SECURITY;
DROP TABLE theme_purchases;
DELETE FROM wallet_transactions WHERE reference_type = 'theme';
ALTER TABLE wallet_transactions DROP CONSTRAINT wallet_transactions_reference_type_check;
ALTER TABLE wallet_transactions ADD CONSTRAINT wallet_transactions_reference_type_check
  CHECK (reference_type IN ('order', 'topup', 'subscription', 'referral'));
DROP TRIGGER wallet_transactions_referral ON wallet_transactions;
CREATE TRIGGER wallet_transactions_referral AFTER INSERT ON wallet_transactions
  FOR EACH ROW WHEN (NEW.type = 'debit' AND NEW.reference_type IN ('order', 'subscription'))
  EXECUTE FUNCTION app.record_referral();
DELETE FROM store_theme_config WHERE theme_id IN
  (SELECT id FROM themes WHERE owner_merchant_id IS NOT NULL OR slug IN ('atelier', 'volt', 'bloom'));
DELETE FROM themes WHERE owner_merchant_id IS NOT NULL OR slug IN ('atelier', 'volt', 'bloom');
ALTER TABLE themes DROP COLUMN rejection_reason;
ALTER TABLE themes DROP COLUMN definition;
ALTER TABLE themes DROP COLUMN price_egp;
ALTER TABLE themes DROP COLUMN status;
ALTER TABLE themes DROP COLUMN owner_merchant_id;
