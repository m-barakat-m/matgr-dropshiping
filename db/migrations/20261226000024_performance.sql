-- مراجعة الأداء: فهارس للمفاتيح الأجنبية الناقصة، وتصفية التاريخ بمدى يستخدم الفهرس

-- migrate:up
CREATE INDEX variant_option_values_option_idx ON variant_option_values (store_id, product_id, option_id);
CREATE INDEX order_items_variant_idx ON order_items (store_id, product_id, variant_id);
CREATE INDEX product_relations_related_idx ON product_relations (store_id, related_id);
CREATE INDEX landing_pages_product_idx ON landing_pages (store_id, product_id);
CREATE INDEX orders_landing_page_idx ON orders (store_id, landing_page_id) WHERE landing_page_id IS NOT NULL;
CREATE INDEX shipments_order_idx ON shipments (store_id, order_id);
CREATE INDEX external_product_links_product_idx ON external_product_links (store_id, product_id);
CREATE INDEX external_order_links_order_idx ON external_order_links (store_id, order_id);
CREATE INDEX ad_events_order_idx ON ad_events (store_id, order_id);

CREATE OR REPLACE FUNCTION app.cod_delivery_stats(p_from date, p_to date)
RETURNS TABLE (orders_count bigint, confirmed bigint, shipped bigint, delivered bigint, returned bigint, delivery_rate numeric)
LANGUAGE sql STABLE AS
$$
  SELECT count(*),
         count(confirmed_at),
         count(shipped_at),
         count(delivered_at),
         count(*) FILTER (WHERE returned_at IS NOT NULL AND delivered_at IS NULL),
         round(100.0 * count(delivered_at) / NULLIF(count(delivered_at)
           + count(*) FILTER (WHERE returned_at IS NOT NULL AND delivered_at IS NULL), 0), 2)
  FROM public.orders
  WHERE store_id = app.current_store_id() AND payment_method = 'cod'
    AND created_at >= p_from::timestamp AT TIME ZONE 'Africa/Cairo'
    AND created_at < (p_to + 1)::timestamp AT TIME ZONE 'Africa/Cairo'
$$;

-- migrate:down
CREATE OR REPLACE FUNCTION app.cod_delivery_stats(p_from date, p_to date)
RETURNS TABLE (orders_count bigint, confirmed bigint, shipped bigint, delivered bigint, returned bigint, delivery_rate numeric)
LANGUAGE sql STABLE AS
$$
  SELECT count(*),
         count(confirmed_at),
         count(shipped_at),
         count(delivered_at),
         count(*) FILTER (WHERE returned_at IS NOT NULL AND delivered_at IS NULL),
         round(100.0 * count(delivered_at) / NULLIF(count(delivered_at)
           + count(*) FILTER (WHERE returned_at IS NOT NULL AND delivered_at IS NULL), 0), 2)
  FROM public.orders
  WHERE store_id = app.current_store_id() AND payment_method = 'cod'
    AND (created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to
$$;
DROP INDEX ad_events_order_idx, external_order_links_order_idx, external_product_links_product_idx,
  shipments_order_idx, orders_landing_page_idx, landing_pages_product_idx, product_relations_related_idx,
  order_items_variant_idx, variant_option_values_option_idx;
