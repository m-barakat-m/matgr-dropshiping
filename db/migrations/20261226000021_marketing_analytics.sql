-- الموجة 4: ربط الإعلانات، وإحصاءات الاستلام والتحويل

-- migrate:up
ALTER TABLE orders ADD COLUMN payment_method text NOT NULL DEFAULT 'cod'
  CHECK (payment_method IN ('cod', 'online'));

-- Meta يشمل Facebook و Instagram
CREATE TABLE store_ad_integrations (
  store_id               uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  provider               text NOT NULL CHECK (provider IN ('meta', 'tiktok')),
  pixel_id               text NOT NULL,
  access_token_encrypted text,
  is_active              boolean NOT NULL DEFAULT true,
  PRIMARY KEY (store_id, provider)
);

-- event_id يمنع تكرار الحدث بين المتصفح والخادم
CREATE TABLE ad_events (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  order_id   uuid,
  provider   text NOT NULL,
  event_name text NOT NULL,
  event_id   text NOT NULL,
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  attempts   integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, provider, event_name, event_id),
  FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id) ON DELETE CASCADE
);
CREATE INDEX ad_events_pending_idx ON ad_events (created_at) WHERE status = 'pending';

-- نسبة الاستلام = المستلم / (المستلم + المرتجع قبل الاستلام)
CREATE FUNCTION app.cod_delivery_stats(p_from date, p_to date)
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

CREATE FUNCTION app.landing_funnel(p_from date, p_to date)
RETURNS TABLE (page_id uuid, views bigint, orders_count bigint, delivered bigint)
LANGUAGE sql STABLE AS
$$
  SELECT p.id,
    COALESCE((SELECT sum(s.views)::bigint FROM public.landing_page_stats s
              WHERE s.page_id = p.id AND s.day BETWEEN p_from AND p_to), 0),
    count(o.id),
    count(o.delivered_at)
  FROM public.landing_pages p
  LEFT JOIN public.orders o ON o.landing_page_id = p.id
    AND (o.created_at AT TIME ZONE 'Africa/Cairo')::date BETWEEN p_from AND p_to
  WHERE p.store_id = app.current_store_id()
  GROUP BY p.id
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['store_ad_integrations', 'ad_events']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;
CREATE POLICY ad_events_worker ON ad_events TO app_worker USING (true) WITH CHECK (true);
GRANT SELECT, INSERT, UPDATE, DELETE ON store_ad_integrations TO app_user;
GRANT SELECT, INSERT ON ad_events TO app_user;
GRANT SELECT, UPDATE ON ad_events TO app_worker;

-- migrate:down
DROP FUNCTION app.landing_funnel(date, date);
DROP FUNCTION app.cod_delivery_stats(date, date);
DROP TABLE ad_events, store_ad_integrations;
ALTER TABLE orders DROP COLUMN payment_method;
