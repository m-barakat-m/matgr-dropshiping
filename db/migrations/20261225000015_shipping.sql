-- أسعار الشحن لكل متجر: للدولة، أو لمحافظة، أو لمجموعة محافظات

-- migrate:up
ALTER TABLE orders ADD COLUMN shipping_fee numeric(14,3) NOT NULL DEFAULT 0 CHECK (shipping_fee >= 0);

CREATE TABLE store_country_shipping (
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  country_id uuid NOT NULL REFERENCES countries(id),
  price      numeric(14,3) NOT NULL CHECK (price >= 0),
  PRIMARY KEY (store_id, country_id)
);

-- محافظة واحدة أو أكثر بسعر واحد
CREATE TABLE shipping_zones (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  country_id uuid NOT NULL REFERENCES countries(id),
  name       text NOT NULL,
  price      numeric(14,3) NOT NULL CHECK (price >= 0),
  is_active  boolean NOT NULL DEFAULT true,
  UNIQUE (store_id, id)
);

CREATE TABLE shipping_zone_governorates (
  store_id       uuid NOT NULL,
  zone_id        uuid NOT NULL,
  governorate_id uuid NOT NULL REFERENCES governorates(id),
  PRIMARY KEY (store_id, governorate_id),  -- المحافظة في مجموعة واحدة فقط
  FOREIGN KEY (store_id, zone_id) REFERENCES shipping_zones (store_id, id) ON DELETE CASCADE
);
CREATE INDEX shipping_zone_governorates_zone_idx ON shipping_zone_governorates (store_id, zone_id);

-- NULL = المتجر لا يشحن لهذه المحافظة
CREATE FUNCTION app.shipping_price(p_governorate uuid) RETURNS numeric LANGUAGE sql STABLE AS
$$
  SELECT COALESCE(
    (SELECT z.price FROM public.shipping_zone_governorates zg
       JOIN public.shipping_zones z ON z.id = zg.zone_id AND z.is_active AND z.country_id = g.country_id
      WHERE zg.store_id = app.current_store_id() AND zg.governorate_id = g.id),
    (SELECT c.price FROM public.store_country_shipping c
      WHERE c.store_id = app.current_store_id() AND c.country_id = g.country_id))
  FROM public.governorates g WHERE g.id = p_governorate
$$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['store_country_shipping', 'shipping_zones', 'shipping_zone_governorates']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO app_user', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;

-- migrate:down
DROP FUNCTION app.shipping_price(uuid);
DROP TABLE shipping_zone_governorates, shipping_zones, store_country_shipping;
ALTER TABLE orders DROP COLUMN shipping_fee;
