-- المرحلة 4: العناوين والطلبات وعدّاد التاجر ومؤشر العميل

-- migrate:up
CREATE TABLE customer_addresses (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id       uuid NOT NULL,
  customer_id    uuid NOT NULL,
  country_id     uuid NOT NULL REFERENCES countries(id),
  governorate_id uuid NOT NULL REFERENCES governorates(id),
  city_id        uuid NOT NULL REFERENCES cities(id),
  address_line   text NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (store_id, customer_id) REFERENCES customers (store_id, id) ON DELETE CASCADE
);
CREATE INDEX customer_addresses_customer_idx ON customer_addresses (store_id, customer_id);

CREATE TABLE orders (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id         uuid NOT NULL REFERENCES stores(id),  -- متجر له طلبات لا يُحذف
  order_number     bigint NOT NULL,                      -- يملؤه الـ trigger
  customer_id      uuid,                                 -- NULL للشراء دون حساب إن سُمح
  customer_name    text NOT NULL,
  customer_phone   text NOT NULL,                        -- بصيغة موحدة من التطبيق
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN
    ('pending', 'confirmed', 'processing', 'shipped', 'delivered', 'returned', 'cancelled', 'refunded')),
  is_locked        boolean NOT NULL DEFAULT false,
  locked_at        timestamptz,
  total_amount     numeric(14,3) NOT NULL CHECK (total_amount >= 0),
  currency         char(3) NOT NULL,
  shipping_address jsonb NOT NULL,
  cancel_reason    text,
  cancelled_by     text CHECK (cancelled_by IN ('customer', 'merchant')),
  confirmed_at     timestamptz,
  shipped_at       timestamptz,
  delivered_at     timestamptz,
  returned_at      timestamptz,
  cancelled_at     timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, id),
  UNIQUE (store_id, order_number),
  FOREIGN KEY (store_id, customer_id) REFERENCES customers (store_id, id) ON DELETE SET NULL (customer_id)
);
CREATE INDEX orders_store_created_idx ON orders (store_id, created_at DESC);
CREATE INDEX orders_customer_idx ON orders (store_id, customer_id, status);
CREATE INDEX orders_phone_idx ON orders (store_id, customer_phone);

CREATE TABLE order_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id     uuid NOT NULL,
  order_id     uuid NOT NULL,
  product_id   uuid,
  variant_id   uuid,
  product_name jsonb NOT NULL,
  quantity     integer NOT NULL CHECK (quantity > 0),
  unit_price   numeric(14,3) NOT NULL CHECK (unit_price >= 0),
  FOREIGN KEY (store_id, order_id) REFERENCES orders (store_id, id) ON DELETE CASCADE,
  FOREIGN KEY (store_id, product_id, variant_id)
    REFERENCES product_variants (store_id, product_id, id) ON DELETE SET NULL (product_id, variant_id)
);
CREATE INDEX order_items_order_idx ON order_items (store_id, order_id);

CREATE TABLE store_order_sequences (
  store_id    uuid PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
  last_number bigint NOT NULL
);

-- العدّ لكل تاجر (كل متاجره) حسب docs/10-pricing-orders.md
CREATE TABLE monthly_order_counters (
  merchant_id uuid NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
  year        integer NOT NULL,
  month       integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  count       integer NOT NULL,
  PRIMARY KEY (merchant_id, year, month)
);

CREATE FUNCTION app.prepare_order() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  local_now timestamp := now() AT TIME ZONE 'Africa/Cairo';
BEGIN
  INSERT INTO store_order_sequences AS s (store_id, last_number) VALUES (NEW.store_id, 1)
  ON CONFLICT (store_id) DO UPDATE SET last_number = s.last_number + 1
  RETURNING last_number INTO NEW.order_number;

  INSERT INTO monthly_order_counters AS c (merchant_id, year, month, count)
  SELECT merchant_id, extract(year FROM local_now), extract(month FROM local_now), 1
  FROM stores WHERE id = NEW.store_id
  ON CONFLICT (merchant_id, year, month) DO UPDATE SET count = c.count + 1;

  -- الحجب يقرره منطق المحفظة (المرحلة 5) لا التطبيق
  NEW.is_locked := false;
  NEW.locked_at := NULL;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_prepare BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION app.prepare_order();

CREATE FUNCTION app.stamp_order_status() RETURNS trigger LANGUAGE plpgsql AS
$$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    CASE NEW.status
      WHEN 'confirmed' THEN NEW.confirmed_at := now();
      WHEN 'shipped'   THEN NEW.shipped_at := now();
      WHEN 'delivered' THEN NEW.delivered_at := now();
      WHEN 'returned'  THEN NEW.returned_at := now();
      WHEN 'cancelled' THEN NEW.cancelled_at := now();
      ELSE NULL;
    END CASE;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_stamp BEFORE UPDATE OF status ON orders
  FOR EACH ROW EXECUTE FUNCTION app.stamp_order_status();
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();

-- طلبات العميل السابقة في نفس المتجر (RLS مطبقة)
CREATE FUNCTION app.customer_history(p_order_id uuid)
RETURNS TABLE (confirmed bigint, unconfirmed bigint, received bigint, refused bigint)
LANGUAGE sql STABLE AS
$$
  SELECT
    count(*) FILTER (WHERE o.confirmed_at IS NOT NULL),
    count(*) FILTER (WHERE o.status = 'cancelled' AND o.shipped_at IS NULL
                       AND (o.cancelled_by = 'customer' OR o.cancel_reason = 'unreachable')),
    count(*) FILTER (WHERE o.delivered_at IS NOT NULL),
    count(*) FILTER (WHERE o.returned_at IS NOT NULL AND o.delivered_at IS NULL)
  FROM public.orders cur
  JOIN public.orders o
    ON o.store_id = cur.store_id AND o.order_number < cur.order_number
   AND (o.customer_id = cur.customer_id OR o.customer_phone = cur.customer_phone)
  WHERE cur.id = p_order_id
$$;

GRANT SELECT, INSERT, UPDATE, DELETE ON customer_addresses TO app_user;
GRANT SELECT, INSERT ON orders, order_items TO app_user;
GRANT UPDATE (status, cancel_reason, cancelled_by, shipping_address) ON orders TO app_user;
GRANT UPDATE ON orders TO app_admin;
GRANT SELECT ON monthly_order_counters TO app_user;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['customer_addresses', 'orders', 'order_items']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;
ALTER TABLE store_order_sequences ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_order_counters ENABLE ROW LEVEL SECURITY;
CREATE POLICY counters_merchant ON monthly_order_counters FOR SELECT
  USING (merchant_id = app.current_merchant_id());
CREATE POLICY counters_admin ON monthly_order_counters FOR SELECT TO app_admin USING (true);

-- migrate:down
DROP FUNCTION app.customer_history(uuid);
DROP TABLE monthly_order_counters, store_order_sequences, order_items, orders, customer_addresses;
DROP FUNCTION app.prepare_order();
DROP FUNCTION app.stamp_order_status();
