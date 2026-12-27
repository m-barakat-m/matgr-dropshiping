-- اختبار المخزون والفئات والإحصائيات
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000b9', 'g@test.local', 'G', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000b9', '00000000-0000-0000-0000-0000000000b9');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000b9', '10000000-0000-0000-0000-0000000000b9', 'S', 'store-s');
INSERT INTO products (id, store_id, slug, name, base_price) VALUES
  ('50000000-0000-0000-0000-0000000000b9', '20000000-0000-0000-0000-0000000000b9', 'p', '{"ar":"منتج"}', 10);
INSERT INTO product_variants (id, store_id, product_id, stock, is_default) VALUES
  ('80000000-0000-0000-0000-0000000000b9', '20000000-0000-0000-0000-0000000000b9',
   '50000000-0000-0000-0000-0000000000b9', 1, true);
INSERT INTO wallets (merchant_id) VALUES ('10000000-0000-0000-0000-0000000000b9');
INSERT INTO wallet_topup_requests
  (merchant_id, method, amount, sender_name, sender_phone, receipt_image_url, status, reviewed_at)
VALUES ('10000000-0000-0000-0000-0000000000b9', 'instapay', 250, 'x', 'x', 'x', 'approved',
        (date_trunc('month', now() AT TIME ZONE 'Africa/Cairo') - interval '1 day') AT TIME ZONE 'Africa/Cairo');

SET LOCAL ROLE app_user;
DO $$
DECLARE
  n integer;
  o1 uuid := '90000000-0000-0000-0000-0000000000b1';
  o2 uuid := '90000000-0000-0000-0000-0000000000b2';
BEGIN
  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000b9', true);
  INSERT INTO orders (id, store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address, idempotency_key)
  VALUES (o1, '20000000-0000-0000-0000-0000000000b9', 0, 'x', '+201000000000', 10, 'EGP', '{}', 'k1'),
         (o2, '20000000-0000-0000-0000-0000000000b9', 0, 'y', '+201000000001', 10, 'EGP', '{}', 'k2');
  INSERT INTO order_items (store_id, order_id, product_id, variant_id, product_name, quantity, unit_price)
  VALUES ('20000000-0000-0000-0000-0000000000b9', o1, '50000000-0000-0000-0000-0000000000b9',
          '80000000-0000-0000-0000-0000000000b9', '{"ar":"منتج"}', 1, 10);
  BEGIN
    INSERT INTO order_items (store_id, order_id, product_id, variant_id, product_name, quantity, unit_price)
    VALUES ('20000000-0000-0000-0000-0000000000b9', o2, '50000000-0000-0000-0000-0000000000b9',
            '80000000-0000-0000-0000-0000000000b9', '{"ar":"منتج"}', 1, 10);
    RAISE EXCEPTION 'oversold the last piece';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  BEGIN
    INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address, idempotency_key)
    VALUES ('20000000-0000-0000-0000-0000000000b9', 0, 'x', '+201000000000', 10, 'EGP', '{}', 'k1');
    RAISE EXCEPTION 'duplicate order accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  UPDATE orders SET status = 'cancelled' WHERE id = o1;
  SELECT stock INTO n FROM product_variants WHERE id = '80000000-0000-0000-0000-0000000000b9';
  IF n <> 1 THEN RAISE EXCEPTION 'stock not restored: %', n; END IF;
END $$;

SET LOCAL ROLE app_admin;
DO $$
DECLARE
  n numeric;
  m uuid := '10000000-0000-0000-0000-0000000000b9';
BEGIN
  PERFORM app.save_credit_tier(201, 300, 'test');
  SELECT credit_limit INTO n FROM wallets WHERE merchant_id = m;
  IF n <> 300 THEN RAISE EXCEPTION 'tier limit: %', n; END IF;
  PERFORM app.set_credit_limit(m, 50, 'test');
  PERFORM app.save_credit_tier(201, 400, 'test');
  SELECT credit_limit INTO n FROM wallets WHERE merchant_id = m;
  IF n <> 50 THEN RAISE EXCEPTION 'manual limit overwritten: %', n; END IF;
  PERFORM app.set_credit_limit(m, NULL, 'test');
  SELECT credit_limit INTO n FROM wallets WHERE merchant_id = m;
  IF n <> 400 THEN RAISE EXCEPTION 'back to tier: %', n; END IF;
END $$;

SET LOCAL ROLE app_worker;
SELECT app.refresh_stats();

SET LOCAL ROLE app_user;
DO $$
DECLARE n bigint;
BEGIN
  SELECT sum(orders_count) INTO n FROM app.store_stats(current_date - 2, current_date + 2);
  IF n <> 2 THEN RAISE EXCEPTION 'stats: %', n; END IF;
END $$;
ROLLBACK;
\echo 'stock, tiers and stats tests passed'
