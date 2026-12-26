-- اختبار تتبع طلب الضيف وتوحيد الهاتف وصلاحية الشحن
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000e9', 't@test.local', 'T', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000e9', '00000000-0000-0000-0000-0000000000e9');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000e9', '10000000-0000-0000-0000-0000000000e9', 'T', 'store-t');

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000e9';
  r record;
  n integer;
BEGIN
  PERFORM set_config('app.store_id', s::text, true);
  INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES (s, 0, 'x', '+201000000000', 10, 'EGP', '{}');
  UPDATE orders SET status = 'processing' WHERE store_id = s;

  SELECT * INTO r FROM app.track_order(1, '+201000000000');
  IF r.status <> 'processing' OR r.processing_at IS NULL THEN RAISE EXCEPTION 'tracking: %', r; END IF;
  SELECT count(*) INTO n FROM app.track_order(1, '+201111111111');
  IF n <> 0 THEN RAISE EXCEPTION 'tracked with wrong phone'; END IF;

  BEGIN
    INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
    VALUES (s, 0, 'x', '01000000000', 10, 'EGP', '{}');
    RAISE EXCEPTION 'non E.164 phone accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  SELECT count(*) INTO n FROM role_permissions rp
  JOIN roles ro ON ro.id = rp.role_id
  JOIN permissions p ON p.id = rp.permission_id
  WHERE p.key = 'shipping:manage' AND ro.key IN ('owner', 'general_manager');
  IF n <> 2 THEN RAISE EXCEPTION 'shipping:manage roles: %', n; END IF;
END $$;
ROLLBACK;
\echo 'guest tracking tests passed'
