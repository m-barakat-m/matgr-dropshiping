-- قائمة عملاء المتجر مرتبة بالأحدث (من قياس الأداء)

-- migrate:up
CREATE INDEX customers_store_created_idx ON customers (store_id, created_at DESC);

-- migrate:down
DROP INDEX customers_store_created_idx;
