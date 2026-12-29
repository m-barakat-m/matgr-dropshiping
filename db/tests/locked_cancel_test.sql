-- الملغي المحجوب لا يُفك ولا يُخصم، وغير الملغي يُفك ويُخصم
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000cc', 'x@test.local', 'X', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000cc', '00000000-0000-0000-0000-0000000000cc');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000cc', '10000000-0000-0000-0000-0000000000cc', 'X', 'store-x');
UPDATE pricing_rules SET free_orders_per_month = 0, extra_order_price = 10 WHERE is_active;
INSERT INTO wallets (merchant_id, credit_limit, limit_override)
VALUES ('10000000-0000-0000-0000-0000000000cc', 0, true);

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000cc';
BEGIN
  PERFORM set_config('app.store_id', s::text, true);
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000cc', true);
  INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES (s, 0, 'x', '+201000000000', 10, 'EGP', '{}'),
         (s, 0, 'y', '+201000000001', 10, 'EGP', '{}');
  UPDATE orders SET status = 'cancelled' WHERE order_number = 1;
  INSERT INTO wallet_topup_requests (merchant_id, method, amount, sender_name, sender_phone, receipt_image_url)
  VALUES ('10000000-0000-0000-0000-0000000000cc', 'instapay', 100, 'x', 'x', 'x');
END $$;

SET LOCAL ROLE app_admin;
DO $$
DECLARE
  n numeric;
  m uuid := '10000000-0000-0000-0000-0000000000cc';
BEGIN
  PERFORM set_config('app.user_id', '00000000-0000-0000-0000-0000000000cc', true);
  PERFORM app.review_topup(id, true) FROM wallet_topup_requests WHERE merchant_id = m;
  SELECT balance INTO n FROM wallets WHERE merchant_id = m;
  IF n <> 90 THEN RAISE EXCEPTION 'balance: %', n; END IF;
  SELECT count(*) INTO n FROM orders
  WHERE store_id = '20000000-0000-0000-0000-0000000000cc' AND is_locked AND status = 'cancelled';
  IF n <> 1 THEN RAISE EXCEPTION 'cancelled order must stay locked'; END IF;
END $$;
ROLLBACK;
\echo 'cancelled locked order tests passed'
