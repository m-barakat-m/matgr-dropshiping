-- اختبار المحفظة والحجب، وعزل الترجمات
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000a1', 'w1@test.local', 'W', 'x'),
  ('00000000-0000-0000-0000-0000000000a2', 'admin@test.local', 'Admin', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-0000000000a1');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-0000000000a1', 'W', 'store-w');
UPDATE pricing_rules SET free_orders_per_month = 1, extra_order_price = 10 WHERE is_active;
INSERT INTO wallets (merchant_id, credit_limit, limit_override) VALUES ('10000000-0000-0000-0000-0000000000a1', 15, true);

SET LOCAL ROLE app_user;
DO $$
DECLARE n numeric;
BEGIN
  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000a1', true);
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000a1', true);
  -- الأول مجاني، الثاني بالدين، الثالث يُحجب
  FOR i IN 1..3 LOOP
    INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
    VALUES ('20000000-0000-0000-0000-0000000000a1', 0, 'x', '+201000000000', 10, 'EGP', '{}');
  END LOOP;
  SELECT count(*) INTO n FROM orders WHERE is_locked;
  IF n <> 1 THEN RAISE EXCEPTION 'locked orders: %', n; END IF;
  SELECT balance INTO n FROM wallets;
  IF n <> -10 THEN RAISE EXCEPTION 'balance: %', n; END IF;

  BEGIN
    UPDATE wallets SET balance = 1000;
    RAISE EXCEPTION 'app updated wallet';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  INSERT INTO wallet_topup_requests (merchant_id, method, amount, sender_name, sender_phone, receipt_image_url)
  VALUES ('10000000-0000-0000-0000-0000000000a1', 'instapay', 100, 'x', 'x', 'x');
  BEGIN
    PERFORM app.review_topup(id, true) FROM wallet_topup_requests;
    RAISE EXCEPTION 'app approved topup';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  INSERT INTO translations (store_id, locale_code, key, value)
  VALUES ('20000000-0000-0000-0000-0000000000a1', 'ar', 'a.b', 'x');
  BEGIN
    INSERT INTO translations (store_id, locale_code, key, value) VALUES (NULL, 'ar', 'a.b', 'x');
    RAISE EXCEPTION 'store wrote platform translation';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

SET LOCAL ROLE app_admin;
DO $$
DECLARE
  n numeric;
  r uuid;
BEGIN
  PERFORM set_config('app.user_id', '00000000-0000-0000-0000-0000000000a2', true);
  SELECT id INTO r FROM wallet_topup_requests WHERE merchant_id = '10000000-0000-0000-0000-0000000000a1';
  PERFORM app.review_topup(r, true);

  SELECT balance INTO n FROM wallets WHERE merchant_id = '10000000-0000-0000-0000-0000000000a1';
  IF n <> 80 THEN RAISE EXCEPTION 'balance after topup: %', n; END IF;
  SELECT count(*) INTO n FROM orders WHERE is_locked AND store_id = '20000000-0000-0000-0000-0000000000a1';
  IF n <> 0 THEN RAISE EXCEPTION 'order still locked'; END IF;

  BEGIN
    PERFORM app.review_topup(r, true);
    RAISE EXCEPTION 'topup approved twice';
  EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
  END;
END $$;
ROLLBACK;
\echo 'wallet and platform tests passed'
