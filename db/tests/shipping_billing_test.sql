-- اختبار أسعار الشحن والباقة وعمولة الإحالة
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000d1', 'r@test.local', 'R', 'x'),
  ('00000000-0000-0000-0000-0000000000d2', 'm@test.local', 'M', 'x'),
  ('00000000-0000-0000-0000-0000000000d3', 'n@test.local', 'N', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000d1', '00000000-0000-0000-0000-0000000000d1');
INSERT INTO merchants (id, user_id, referred_by) VALUES
  ('10000000-0000-0000-0000-0000000000d2', '00000000-0000-0000-0000-0000000000d2', '10000000-0000-0000-0000-0000000000d1'),
  ('10000000-0000-0000-0000-0000000000d3', '00000000-0000-0000-0000-0000000000d3', '10000000-0000-0000-0000-0000000000d1');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000d2', '10000000-0000-0000-0000-0000000000d2', 'M', 'store-m'),
  ('20000000-0000-0000-0000-0000000000d3', '10000000-0000-0000-0000-0000000000d3', 'N', 'store-n');
UPDATE pricing_rules SET free_orders_per_month = 0, extra_order_price = 10, usd_egp_rate = 50 WHERE is_active;
INSERT INTO wallets (merchant_id, balance) VALUES ('10000000-0000-0000-0000-0000000000d2', 5000);

SET LOCAL ROLE app_user;
DO $$
DECLARE
  n numeric;
  g1 uuid;
  g2 uuid;
  other uuid;
  z uuid := 'a0000000-0000-0000-0000-000000000001';
  eg uuid;
BEGIN
  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000d2', true);
  SELECT id INTO eg FROM countries WHERE slug = 'egypt';
  SELECT id INTO g1 FROM governorates WHERE country_id = eg ORDER BY slug LIMIT 1;
  SELECT id INTO g2 FROM governorates WHERE country_id = eg ORDER BY slug LIMIT 1 OFFSET 1;
  SELECT id INTO other FROM governorates WHERE country_id <> eg LIMIT 1;
  INSERT INTO store_country_shipping VALUES ('20000000-0000-0000-0000-0000000000d2', eg, 50);
  INSERT INTO shipping_zones (id, store_id, country_id, name, price)
  VALUES (z, '20000000-0000-0000-0000-0000000000d2', eg, 'near', 30);
  INSERT INTO shipping_zone_governorates VALUES ('20000000-0000-0000-0000-0000000000d2', z, g1);
  IF app.shipping_price(g1) <> 30 OR app.shipping_price(g2) <> 50 OR app.shipping_price(other) IS NOT NULL THEN
    RAISE EXCEPTION 'shipping price';
  END IF;

  -- اشتراك 40$ × 50 = 2000، وعمولته 400 تصرف فوراً، وطلبه بعدها مجاني
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000d2', true);
  PERFORM app.subscribe('unlimited');
  INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES ('20000000-0000-0000-0000-0000000000d2', 0, 'x', '+201000000000', 10, 'EGP', '{}');
  SELECT balance INTO n FROM wallets;
  IF n <> 3000 THEN RAISE EXCEPTION 'subscriber balance: %', n; END IF;
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000d1', true);
  SELECT balance INTO n FROM wallets;
  IF n <> 400 THEN RAISE EXCEPTION 'commission: %', n; END IF;

  -- طلب بالدين: العمولة معلقة
  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000d3', true);
  INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES ('20000000-0000-0000-0000-0000000000d3', 0, 'x', '+201000000000', 10, 'EGP', '{}');
  SELECT balance INTO n FROM wallets;
  IF n <> 400 THEN RAISE EXCEPTION 'commission paid before collection: %', n; END IF;
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000d3', true);
  INSERT INTO wallet_topup_requests (merchant_id, method, amount, sender_name, sender_phone, receipt_image_url)
  VALUES ('10000000-0000-0000-0000-0000000000d3', 'instapay', 100, 'x', 'x', 'x');

  BEGIN
    UPDATE merchants SET referred_by = NULL WHERE id = '10000000-0000-0000-0000-0000000000d3';
    RAISE EXCEPTION 'referral changed';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;

SET LOCAL ROLE app_admin;
DO $$
DECLARE n numeric;
BEGIN
  PERFORM set_config('app.user_id', '00000000-0000-0000-0000-0000000000d1', true);
  PERFORM app.review_topup(id, true) FROM wallet_topup_requests
  WHERE merchant_id = '10000000-0000-0000-0000-0000000000d3';
  SELECT balance INTO n FROM wallets WHERE merchant_id = '10000000-0000-0000-0000-0000000000d1';
  IF n <> 402 THEN RAISE EXCEPTION 'commission after collection: %', n; END IF;
END $$;
ROLLBACK;
\echo 'shipping and billing tests passed'
