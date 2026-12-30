-- اختبار المنتجات المرتبطة وصفحات الهبوط وخصم العملاء السابقين
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000f7', 'l@test.local', 'L', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000f7', '00000000-0000-0000-0000-0000000000f7');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000f7', '10000000-0000-0000-0000-0000000000f7', 'L', 'store-l');
INSERT INTO products (id, store_id, slug, name, base_price) VALUES
  ('50000000-0000-0000-0000-0000000000f7', '20000000-0000-0000-0000-0000000000f7', 'p', '{"ar":"منتج"}', 100),
  ('50000000-0000-0000-0000-0000000000f8', '20000000-0000-0000-0000-0000000000f7', 'q', '{"ar":"آخر"}', 50);
INSERT INTO product_variants (id, store_id, product_id, stock, is_default) VALUES
  ('80000000-0000-0000-0000-0000000000f7', '20000000-0000-0000-0000-0000000000f7',
   '50000000-0000-0000-0000-0000000000f7', 10, true);

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000f7';
  o1 uuid := '90000000-0000-0000-0000-0000000000f1';
  o2 uuid := '90000000-0000-0000-0000-0000000000f2';
  pg uuid := 'b0000000-0000-0000-0000-000000000001';
  o uuid;
  n numeric;
BEGIN
  PERFORM set_config('app.store_id', s::text, true);
  INSERT INTO product_relations (store_id, product_id, related_id, kind)
  VALUES (s, '50000000-0000-0000-0000-0000000000f7', '50000000-0000-0000-0000-0000000000f8', 'cross_sell');
  INSERT INTO landing_pages (id, store_id, slug, title, is_published) VALUES (pg, s, 'offer', '{"ar":"عرض"}', true);
  PERFORM app.record_page_view(pg);
  PERFORM app.record_page_view(pg);
  SELECT views INTO n FROM landing_page_stats WHERE page_id = pg;
  IF n <> 2 THEN RAISE EXCEPTION 'views: %', n; END IF;

  INSERT INTO loyalty_rules (store_id, min_delivered_orders, discount_percent) VALUES (s, 1, 10);
  FOREACH o IN ARRAY ARRAY[o1, o2] LOOP
    INSERT INTO orders (id, store_id, order_number, customer_name, customer_phone, total_amount, shipping_fee, currency, shipping_address, landing_page_id)
    VALUES (o, s, 0, 'x', '+201000000000', 130, 30, 'EGP', '{}', pg);
    INSERT INTO order_items (store_id, order_id, product_id, variant_id, product_name, quantity, unit_price)
    VALUES (s, o, '50000000-0000-0000-0000-0000000000f7', '80000000-0000-0000-0000-0000000000f7', '{"ar":"منتج"}', 1, 100);
    IF o = o1 THEN
      IF app.apply_loyalty(o1) <> 0 THEN RAISE EXCEPTION 'discount for new customer'; END IF;
      UPDATE orders SET status = 'delivered' WHERE id = o1;
    END IF;
  END LOOP;
  IF app.apply_loyalty(o2) <> 10 THEN RAISE EXCEPTION 'loyalty discount'; END IF;
  SELECT total_amount INTO n FROM orders WHERE id = o2;
  IF n <> 120 THEN RAISE EXCEPTION 'total: %', n; END IF;
  IF (SELECT product_id FROM app.top_products(1)) IS DISTINCT FROM '50000000-0000-0000-0000-0000000000f7'::uuid THEN
    RAISE EXCEPTION 'top products';
  END IF;
END $$;
ROLLBACK;
\echo 'growth tests passed'
