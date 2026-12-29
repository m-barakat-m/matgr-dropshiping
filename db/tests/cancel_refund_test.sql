-- الملغي قبل الشحن: رد الرسم والعمولة (المصروفة والمعلقة) وتحرير العدّاد
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000f1', 'r1@test.local', 'R', 'x'),
  ('00000000-0000-0000-0000-0000000000f2', 'r2@test.local', 'M', 'x'),
  ('00000000-0000-0000-0000-0000000000f3', 'r3@test.local', 'N', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000f1', '00000000-0000-0000-0000-0000000000f1');
INSERT INTO merchants (id, user_id, referred_by) VALUES
  ('10000000-0000-0000-0000-0000000000f2', '00000000-0000-0000-0000-0000000000f2', '10000000-0000-0000-0000-0000000000f1'),
  ('10000000-0000-0000-0000-0000000000f3', '00000000-0000-0000-0000-0000000000f3', '10000000-0000-0000-0000-0000000000f1');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000f2', '10000000-0000-0000-0000-0000000000f2', 'M', 'store-rm'),
  ('20000000-0000-0000-0000-0000000000f3', '10000000-0000-0000-0000-0000000000f3', 'N', 'store-rn');
UPDATE pricing_rules SET free_orders_per_month = 0, extra_order_price = 10 WHERE is_active;
INSERT INTO wallets (merchant_id, balance) VALUES ('10000000-0000-0000-0000-0000000000f2', 100);

SET LOCAL ROLE app_user;
DO $$
DECLARE
  m uuid;
  s uuid;
  n numeric;
BEGIN
  -- f2 يدفع من رصيده (عمولة مصروفة)، و f3 بالدين (عمولة معلقة)
  FOREACH m IN ARRAY ARRAY['10000000-0000-0000-0000-0000000000f2', '10000000-0000-0000-0000-0000000000f3']::uuid[] LOOP
    s := ('2' || substr(m::text, 2))::uuid;
    PERFORM set_config('app.store_id', s::text, true);
    PERFORM set_config('app.merchant_id', m::text, true);
    INSERT INTO orders (store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
    VALUES (s, 0, 'x', '+201000000000', 10, 'EGP', '{}');
    UPDATE orders SET status = 'cancelled' WHERE store_id = s;

    SELECT balance INTO n FROM wallets;
    IF n <> (CASE WHEN m::text LIKE '%f2' THEN 100 ELSE 0 END) THEN RAISE EXCEPTION 'refund: %', n; END IF;
    SELECT count INTO n FROM monthly_order_counters;
    IF n <> 0 THEN RAISE EXCEPTION 'counter: %', n; END IF;
  END LOOP;

  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000f1', true);
  SELECT balance INTO n FROM wallets;
  IF n <> 0 THEN RAISE EXCEPTION 'commission not reversed: %', n; END IF;
  SELECT count(*) INTO n FROM referral_commissions WHERE reversed_at IS NULL;
  IF n <> 0 THEN RAISE EXCEPTION 'open commissions: %', n; END IF;
END $$;
ROLLBACK;
\echo 'cancelled order refund tests passed'
