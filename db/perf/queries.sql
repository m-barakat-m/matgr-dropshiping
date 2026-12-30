-- أهم استعلامات الخادم كما تعمل تحت RLS
\set ON_ERROR_STOP on
SELECT set_config('app.store_id', md5('s1')::uuid::text, false) AS store,
       set_config('app.merchant_id', md5('m1')::uuid::text, false) AS merchant;
SELECT id AS order_id, order_number, customer_phone FROM orders
WHERE store_id = md5('s1')::uuid ORDER BY created_at DESC LIMIT 1 \gset
SET ROLE app_user;

\qecho '=== 1 orders list'
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE store_id = app.current_store_id()
ORDER BY created_at DESC LIMIT 50;
\qecho '=== 2 orders by status'
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders WHERE store_id = app.current_store_id() AND status = 'pending'
ORDER BY created_at DESC LIMIT 50;
\qecho '=== 3 locked orders'
EXPLAIN (ANALYZE, BUFFERS) SELECT id FROM orders WHERE store_id = app.current_store_id() AND is_locked;
\qecho '=== 4 orders by phone'
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM orders
WHERE store_id = app.current_store_id() AND customer_phone = :'customer_phone';
\qecho '=== 5 customer history'
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM app.customer_history(:'order_id'::uuid);
\qecho '=== 6 cod delivery stats, 30 days'
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM app.cod_delivery_stats(current_date - 30, current_date);
\qecho '=== 7 track order'
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM app.track_order(:order_number, :'customer_phone');
\qecho '=== 8 products list'
EXPLAIN (ANALYZE, BUFFERS) SELECT * FROM products WHERE store_id = app.current_store_id()
ORDER BY created_at DESC LIMIT 50;
\qecho '=== 9 customers list'
EXPLAIN (ANALYZE, BUFFERS) SELECT id, email, full_name FROM customers WHERE store_id = app.current_store_id()
ORDER BY created_at DESC LIMIT 50;
