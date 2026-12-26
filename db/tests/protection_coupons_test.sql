-- اختبار الحظر والكوبونات ومهام الملفات
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000c7', 'k@test.local', 'K', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000c7', '00000000-0000-0000-0000-0000000000c7');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000c7', '10000000-0000-0000-0000-0000000000c7', 'K', 'store-k');
INSERT INTO products (id, store_id, slug, name, base_price) VALUES
  ('50000000-0000-0000-0000-0000000000c7', '20000000-0000-0000-0000-0000000000c7', 'p', '{"ar":"منتج"}', 100);
INSERT INTO product_variants (id, store_id, product_id, stock, is_default) VALUES
  ('80000000-0000-0000-0000-0000000000c7', '20000000-0000-0000-0000-0000000000c7',
   '50000000-0000-0000-0000-0000000000c7', 10, true);

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000c7';
  o1 uuid := '90000000-0000-0000-0000-0000000000c1';
  o2 uuid := '90000000-0000-0000-0000-0000000000c2';
  o uuid;
  n numeric;
BEGIN
  PERFORM set_config('app.store_id', s::text, true);
  INSERT INTO coupons (store_id, code, type, value, max_uses) VALUES (s, 'SAVE10', 'percent', 10, 1);
  FOREACH o IN ARRAY ARRAY[o1, o2] LOOP
    INSERT INTO orders (id, store_id, order_number, customer_name, customer_phone, total_amount, shipping_fee, currency, shipping_address)
    VALUES (o, s, 0, 'x', '+201000000000', 130, 30, 'EGP', '{}');
    INSERT INTO order_items (store_id, order_id, product_id, variant_id, product_name, quantity, unit_price)
    VALUES (s, o, '50000000-0000-0000-0000-0000000000c7', '80000000-0000-0000-0000-0000000000c7', '{"ar":"منتج"}', 1, 100);
  END LOOP;

  IF app.apply_coupon(o1, 'save10') <> 10 THEN RAISE EXCEPTION 'discount'; END IF;
  SELECT total_amount INTO n FROM orders WHERE id = o1;
  IF n <> 120 THEN RAISE EXCEPTION 'total: %', n; END IF;
  BEGIN
    PERFORM app.apply_coupon(o2, 'SAVE10');
    RAISE EXCEPTION 'coupon over limit';
  EXCEPTION WHEN SQLSTATE 'P1002' THEN NULL;
  END;
  UPDATE orders SET status = 'cancelled' WHERE id = o1;
  PERFORM app.apply_coupon(o2, 'SAVE10');

  INSERT INTO store_blocked_phones (store_id, phone) VALUES (s, '+201999999999');
  INSERT INTO store_blocked_countries (store_id, iso2) VALUES (s, 'XX');
  BEGIN
    INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
    VALUES (s, 0, 'x', '+201999999999', 1, 'EGP', '{}');
    RAISE EXCEPTION 'blocked phone accepted';
  EXCEPTION WHEN SQLSTATE 'P1001' THEN NULL;
  END;
  BEGIN
    INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address, client_country)
    VALUES (s, 0, 'x', '+201000000000', 1, 'EGP', '{}', 'XX');
    RAISE EXCEPTION 'blocked country accepted';
  EXCEPTION WHEN SQLSTATE 'P1001' THEN NULL;
  END;

  INSERT INTO data_jobs (store_id, user_id, kind)
  VALUES (s, '00000000-0000-0000-0000-0000000000c7', 'orders_export');
  BEGIN
    UPDATE data_jobs SET status = 'done';
    RAISE EXCEPTION 'app updated job';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

SET LOCAL ROLE app_worker;
UPDATE data_jobs SET status = 'processing' WHERE store_id = '20000000-0000-0000-0000-0000000000c7';
ROLLBACK;
\echo 'protection and coupons tests passed'
