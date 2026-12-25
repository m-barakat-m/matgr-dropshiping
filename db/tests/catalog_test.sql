-- اختبار الكتالوج: التسعير والعزل. يُشغَّل بعد الـ migrations، ولا يترك بيانات
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000c1', 'c1@test.local', 'C', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-0000000000c1');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000c1', '10000000-0000-0000-0000-0000000000c1', 'C', 'store-c'),
  ('20000000-0000-0000-0000-0000000000c2', '10000000-0000-0000-0000-0000000000c1', 'D', 'store-d');

SET LOCAL ROLE app_user;
SELECT set_config('app.store_id', '20000000-0000-0000-0000-0000000000c1', true);

INSERT INTO products (id, store_id, slug, name, base_price) VALUES
  ('50000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-0000000000c1', 'shirt', '{"ar":"قميص"}', 100);
INSERT INTO product_options (id, store_id, product_id, name) VALUES
  ('60000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-0000000000c1', '50000000-0000-0000-0000-000000000001', '{"ar":"المقاس"}'),
  ('60000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-0000000000c1', '50000000-0000-0000-0000-000000000001', '{"ar":"اللون"}');
INSERT INTO product_option_values (id, store_id, option_id, value, price_override) VALUES
  ('70000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-0000000000c1', '60000000-0000-0000-0000-000000000001', '{"ar":"XL"}', 120),
  ('70000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-0000000000c1', '60000000-0000-0000-0000-000000000002', '{"ar":"أحمر"}', 130);
INSERT INTO product_variants (id, store_id, product_id, price) VALUES
  ('80000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-0000000000c1', '50000000-0000-0000-0000-000000000001', NULL),
  ('80000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-0000000000c1', '50000000-0000-0000-0000-000000000001', 90),
  ('80000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-0000000000c1', '50000000-0000-0000-0000-000000000001', NULL);
INSERT INTO variant_option_values (store_id, product_id, variant_id, option_id, option_value_id)
SELECT '20000000-0000-0000-0000-0000000000c1', '50000000-0000-0000-0000-000000000001',
       '80000000-0000-0000-0000-000000000001', option_id, id
FROM product_option_values;

DO $$
DECLARE n int;
BEGIN
  IF app.variant_price('80000000-0000-0000-0000-000000000001') <> 130 THEN
    RAISE EXCEPTION 'highest value price expected';
  END IF;
  IF app.variant_price('80000000-0000-0000-0000-000000000002') <> 90 THEN
    RAISE EXCEPTION 'variant price expected';
  END IF;
  IF app.variant_price('80000000-0000-0000-0000-000000000003') <> 100 THEN
    RAISE EXCEPTION 'base price expected';
  END IF;

  BEGIN
    INSERT INTO products (store_id, slug, name, base_price)
    VALUES ('20000000-0000-0000-0000-0000000000c1', 'en-only', '{"en":"x"}', 1);
    RAISE EXCEPTION 'missing default locale accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000c2', true);
  SELECT count(*) INTO n FROM products;
  IF n <> 0 THEN RAISE EXCEPTION 'foreign products visible'; END IF;
END $$;
ROLLBACK;
\echo 'catalog tests passed'
