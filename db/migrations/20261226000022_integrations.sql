-- الموجة 5: شركات الشحن، ومنصات الأفلييت والدروب شيبينج

-- migrate:up
-- تضاف الشركات من لوحة الأدمن
CREATE TABLE carriers (
  key       text PRIMARY KEY CHECK (key ~ '^[a-z0-9_]+$'),
  name      text NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);

CREATE TABLE store_carrier_accounts (
  store_id              uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  carrier_key           text NOT NULL REFERENCES carriers(key),
  credentials_encrypted text NOT NULL,
  is_active             boolean NOT NULL DEFAULT true,
  PRIMARY KEY (store_id, carrier_key)
);

CREATE TABLE shipments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id        uuid NOT NULL,
  order_id        uuid NOT NULL,
  carrier_key     text NOT NULL REFERENCES carriers(key),
  tracking_number text NOT NULL,
  status          text NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'picked_up', 'in_transit', 'delivered', 'returned', 'cancelled')),
  cod_amount      numeric(14,3) NOT NULL DEFAULT 0 CHECK (cod_amount >= 0),
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, id),
  UNIQUE (carrier_key, tracking_number),
  FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id) ON DELETE CASCADE
);
-- شحنة نشطة واحدة للطلب
CREATE UNIQUE INDEX shipments_active_uq ON shipments (order_id) WHERE status NOT IN ('cancelled', 'returned');
CREATE TRIGGER shipments_updated_at BEFORE UPDATE ON shipments
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();

-- external_id يمنع معالجة نفس webhook مرتين
CREATE TABLE shipment_events (
  shipment_id uuid NOT NULL,
  store_id    uuid NOT NULL,
  external_id text NOT NULL,
  status      text NOT NULL,
  occurred_at timestamptz NOT NULL,
  PRIMARY KEY (shipment_id, external_id),
  FOREIGN KEY (store_id, shipment_id) REFERENCES shipments (store_id, id) ON DELETE CASCADE
);

CREATE TABLE external_connections (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id              uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  kind                  text NOT NULL CHECK (kind IN ('affiliate', 'dropshipping')),
  platform              text NOT NULL,
  credentials_encrypted text NOT NULL,
  is_active             boolean NOT NULL DEFAULT true,
  UNIQUE (store_id, id),
  UNIQUE (store_id, kind, platform)
);

CREATE TABLE external_product_links (
  store_id      uuid NOT NULL,
  connection_id uuid NOT NULL,
  product_id    uuid NOT NULL,
  external_id   text NOT NULL,
  PRIMARY KEY (connection_id, external_id),
  FOREIGN KEY (store_id, connection_id) REFERENCES external_connections (store_id, id) ON DELETE CASCADE,
  FOREIGN KEY (store_id, product_id) REFERENCES products (store_id, id) ON DELETE CASCADE
);

CREATE TABLE external_order_links (
  store_id          uuid NOT NULL,
  connection_id     uuid NOT NULL,
  order_id          uuid NOT NULL,
  external_order_id text NOT NULL,
  PRIMARY KEY (connection_id, order_id),
  UNIQUE (connection_id, external_order_id),
  FOREIGN KEY (store_id, connection_id) REFERENCES external_connections (store_id, id) ON DELETE CASCADE,
  FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id) ON DELETE CASCADE
);

-- مفاتيح واردة من المنصات. يخزن الـ hash فقط
CREATE TABLE store_api_keys (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  name       text NOT NULL,
  key_hash   text NOT NULL UNIQUE,
  scopes     text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz
);

-- قبل معرفة المتجر
CREATE FUNCTION app.find_api_key(p_hash text)
RETURNS TABLE (store_id uuid, scopes text[])
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT k.store_id, k.scopes FROM public.store_api_keys k WHERE k.key_hash = p_hash AND k.revoked_at IS NULL $$;

CREATE FUNCTION app.find_shipment(p_carrier text, p_tracking text)
RETURNS TABLE (store_id uuid, shipment_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT s.store_id, s.id FROM public.shipments s WHERE s.carrier_key = p_carrier AND s.tracking_number = p_tracking $$;

REVOKE ALL ON FUNCTION app.find_api_key(text), app.find_shipment(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.find_api_key(text), app.find_shipment(text, text) TO app_user;

GRANT SELECT ON carriers TO app_user;
GRANT INSERT, UPDATE ON carriers TO app_admin;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['store_carrier_accounts', 'shipments', 'shipment_events', 'external_connections',
                           'external_product_links', 'external_order_links', 'store_api_keys']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO app_user', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;

-- migrate:down
DROP FUNCTION app.find_shipment(text, text);
DROP FUNCTION app.find_api_key(text);
DROP TABLE store_api_keys, external_order_links, external_product_links, external_connections,
  shipment_events, shipments, store_carrier_accounts, carriers;
