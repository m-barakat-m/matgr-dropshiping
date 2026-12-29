-- الموجة 3: الكروس سيل والأب سيل، صفحات الهبوط، وخصم العملاء السابقين

-- migrate:up
CREATE TABLE product_relations (
  store_id   uuid NOT NULL,
  product_id uuid NOT NULL,
  related_id uuid NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('cross_sell', 'up_sell')),
  sort_order integer NOT NULL DEFAULT 0,
  PRIMARY KEY (product_id, related_id, kind),
  CHECK (product_id <> related_id),
  FOREIGN KEY (store_id, product_id) REFERENCES products (store_id, id) ON DELETE CASCADE,
  FOREIGN KEY (store_id, related_id) REFERENCES products (store_id, id) ON DELETE CASCADE
);

CREATE TABLE landing_pages (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id     uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  product_id   uuid,
  slug         text NOT NULL,
  title        jsonb NOT NULL CHECK (jsonb_typeof(title) = 'object' AND title <> '{}'),
  blocks       jsonb NOT NULL DEFAULT '[]' CHECK (jsonb_typeof(blocks) = 'array'),
  is_published boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, id),
  UNIQUE (store_id, slug),
  FOREIGN KEY (store_id, product_id) REFERENCES products (store_id, id) ON DELETE SET NULL (product_id)
);
CREATE TRIGGER landing_pages_updated_at BEFORE UPDATE ON landing_pages
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();

-- الزيارات اليومية، والتحويل من orders.landing_page_id
CREATE TABLE landing_page_stats (
  store_id uuid NOT NULL,
  page_id  uuid NOT NULL,
  day      date NOT NULL,
  views    bigint NOT NULL,
  PRIMARY KEY (page_id, day),
  FOREIGN KEY (store_id, page_id) REFERENCES landing_pages (store_id, id) ON DELETE CASCADE
);
ALTER TABLE orders ADD COLUMN landing_page_id uuid;
ALTER TABLE orders ADD CONSTRAINT orders_landing_page_fk FOREIGN KEY (store_id, landing_page_id)
  REFERENCES landing_pages (store_id, id) ON DELETE SET NULL (landing_page_id);

CREATE FUNCTION app.record_page_view(p_page uuid) RETURNS void
LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
  INSERT INTO landing_page_stats AS s (store_id, page_id, day, views)
  SELECT store_id, id, (now() AT TIME ZONE 'Africa/Cairo')::date, 1 FROM landing_pages
  WHERE id = p_page AND store_id = app.current_store_id() AND is_published
  ON CONFLICT (page_id, day) DO UPDATE SET views = s.views + 1
$$;

-- خصم حسب عدد الطلبات المستلمة سابقاً بنفس الهاتف في نفس المتجر
CREATE TABLE loyalty_rules (
  store_id             uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  min_delivered_orders integer NOT NULL CHECK (min_delivered_orders > 0),
  discount_percent     numeric(5,2) NOT NULL CHECK (discount_percent > 0 AND discount_percent <= 100),
  is_active            boolean NOT NULL DEFAULT true,
  PRIMARY KEY (store_id, min_delivered_orders)
);

-- لا يجتمع مع كوبون: الكوبون المطبق بعده يحل محله
CREATE FUNCTION app.apply_loyalty(p_order uuid) RETURNS numeric
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  s uuid := app.current_store_id();
  o record;
  v_percent numeric;
  v_subtotal numeric;
  v_discount numeric(14,3);
BEGIN
  SELECT customer_phone, shipping_fee INTO o FROM orders
  WHERE id = p_order AND store_id = s AND status = 'pending' AND coupon_id IS NULL FOR UPDATE;
  IF NOT FOUND THEN RETURN 0; END IF;

  SELECT discount_percent INTO v_percent FROM loyalty_rules
  WHERE store_id = s AND is_active AND min_delivered_orders <=
    (SELECT count(*) FROM orders
     WHERE store_id = s AND customer_phone = o.customer_phone AND delivered_at IS NOT NULL)
  ORDER BY min_delivered_orders DESC LIMIT 1;
  IF v_percent IS NULL THEN RETURN 0; END IF;

  SELECT COALESCE(sum(quantity * unit_price), 0) INTO v_subtotal FROM order_items WHERE order_id = p_order;
  v_discount := round(v_subtotal * v_percent / 100, 3);
  UPDATE orders SET discount_amount = v_discount,
                    total_amount = v_subtotal + o.shipping_fee - v_discount
  WHERE id = p_order;
  RETURN v_discount;
END $$;

REVOKE ALL ON FUNCTION app.record_page_view(uuid), app.apply_loyalty(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.record_page_view(uuid), app.apply_loyalty(uuid) TO app_user;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['product_relations', 'landing_pages', 'landing_page_stats', 'loyalty_rules']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON product_relations, landing_pages, loyalty_rules TO app_user;
GRANT SELECT ON landing_page_stats TO app_user;

-- migrate:down
DROP FUNCTION app.apply_loyalty(uuid);
DROP FUNCTION app.record_page_view(uuid);
ALTER TABLE orders DROP CONSTRAINT orders_landing_page_fk;
ALTER TABLE orders DROP COLUMN landing_page_id;
DROP TABLE loyalty_rules, landing_page_stats, landing_pages, product_relations;
