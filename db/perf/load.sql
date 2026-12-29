-- بيانات حمل لقاعدة مؤقتة فقط: 20 متجراً، 10 آلاف منتج، 50 ألف عميل، 200 ألف طلب
\set ON_ERROR_STOP on
BEGIN;
SET LOCAL session_replication_role = replica;  -- تعطيل الـ triggers أثناء التحميل (superuser)

INSERT INTO users (id, email, full_name, password_hash)
SELECT md5('u' || i)::uuid, 'u' || i || '@perf.local', 'U', 'x' FROM generate_series(1, 20) i;
INSERT INTO merchants (id, user_id)
SELECT md5('m' || i)::uuid, md5('u' || i)::uuid FROM generate_series(1, 20) i;
INSERT INTO stores (id, merchant_id, name, subdomain)
SELECT md5('s' || i)::uuid, md5('m' || i)::uuid, 'S' || i, 'perf-store-' || i FROM generate_series(1, 20) i;

INSERT INTO products (id, store_id, slug, name, base_price, created_at)
SELECT md5('p' || i)::uuid, md5('s' || (i % 20 + 1))::uuid, 'p' || i, '{"ar":"منتج"}', 100,
       now() - (i % 365) * interval '1 day'
FROM generate_series(1, 10000) i;

INSERT INTO customers (id, store_id, email, full_name, password_hash)
SELECT md5('c' || i)::uuid, md5('s' || (i % 20 + 1))::uuid, 'c' || i || '@perf.local', 'C', 'x'
FROM generate_series(1, 50000) i;

-- العميل i مرتبط بنفس متجر الطلب لأن 50000 من مضاعفات 20
INSERT INTO orders (store_id, order_number, customer_id, customer_name, customer_phone, status, is_locked,
                    total_amount, currency, shipping_address, confirmed_at, delivered_at, created_at)
SELECT md5('s' || (i % 20 + 1))::uuid, i, md5('c' || ((i - 1) % 50000 + 1))::uuid, 'C',
       '+2010' || lpad(((i - 1) % 50000 + 1)::text, 8, '0'),
       (ARRAY['pending', 'confirmed', 'delivered', 'cancelled'])[i / 20 % 4 + 1],
       i % 997 = 0, 100, 'EGP', '{}',
       CASE WHEN i / 20 % 4 IN (1, 2) THEN now() END,
       CASE WHEN i / 20 % 4 = 2 THEN now() END,
       now() - (i % 365) * interval '1 day'
FROM generate_series(1, 200000) i;
COMMIT;
ANALYZE;
