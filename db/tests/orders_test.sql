-- اختبار الطلبات: العدّاد لكل تاجر، ومؤشر العميل، ومنع فك الحجب
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'f1@test.local', 'F', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f1');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000f1', '10000000-0000-0000-0000-0000000000f1', 'G', 'store-g'),
  ('20000000-0000-0000-0000-0000000000f2', '10000000-0000-0000-0000-0000000000f1', 'H', 'store-h');

SET LOCAL ROLE app_user;

DO $$
DECLARE
  n bigint;
  o1 uuid := '90000000-0000-0000-0000-000000000001';
  o2 uuid := '90000000-0000-0000-0000-000000000002';
  h record;
BEGIN
  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000f1', true);
  INSERT INTO orders (id, store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES (o1, '20000000-0000-0000-0000-0000000000f1', 0, 'x', '+201000000000', 10, 'EGP', '{}');
  UPDATE orders SET status = 'confirmed' WHERE id = o1;
  UPDATE orders SET status = 'delivered' WHERE id = o1;

  INSERT INTO orders (id, store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES (o2, '20000000-0000-0000-0000-0000000000f1', 0, 'x', '+201000000000', 10, 'EGP', '{}');
  SELECT * INTO h FROM app.customer_history(o2);
  IF h.confirmed <> 1 OR h.received <> 1 OR h.refused <> 0 OR h.unconfirmed <> 0 THEN
    RAISE EXCEPTION 'wrong history: %', h;
  END IF;

  BEGIN
    UPDATE orders SET is_locked = false WHERE id = o2;
    RAISE EXCEPTION 'app changed lock flag';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000f2', true);
  SELECT count(*) INTO n FROM orders;
  IF n <> 0 THEN RAISE EXCEPTION 'foreign orders visible'; END IF;
  INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES ('20000000-0000-0000-0000-0000000000f2', 0, 'y', '+201000000000', 10, 'EGP', '{}');
  SELECT order_number INTO n FROM orders;
  IF n <> 1 THEN RAISE EXCEPTION 'order number per store: %', n; END IF;

  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000f1', true);
  SELECT count INTO n FROM monthly_order_counters;
  IF n <> 3 THEN RAISE EXCEPTION 'merchant counter: %', n; END IF;
END $$;
ROLLBACK;
\echo 'orders tests passed'
