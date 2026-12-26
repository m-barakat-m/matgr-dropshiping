-- الموجة 3: كوبونات المتجر

-- migrate:up
CREATE TABLE coupons (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id           uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  code               citext NOT NULL,
  type               text NOT NULL CHECK (type IN ('percent', 'fixed')),
  value              numeric(14,3) NOT NULL CHECK (value > 0),
  min_subtotal       numeric(14,3) NOT NULL DEFAULT 0 CHECK (min_subtotal >= 0),
  max_uses           integer CHECK (max_uses > 0),
  max_uses_per_phone integer CHECK (max_uses_per_phone > 0),
  starts_at          timestamptz,
  ends_at            timestamptz,
  is_active          boolean NOT NULL DEFAULT true,
  used_count         integer NOT NULL DEFAULT 0,
  created_at         timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, id),
  UNIQUE (store_id, code),
  CHECK (type <> 'percent' OR value <= 100)
);

ALTER TABLE orders ADD COLUMN coupon_id uuid;
ALTER TABLE orders ADD COLUMN discount_amount numeric(14,3) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0);

CREATE TABLE coupon_redemptions (
  order_id       uuid PRIMARY KEY,
  store_id       uuid NOT NULL,
  coupon_id      uuid NOT NULL,
  customer_phone text NOT NULL,
  discount       numeric(14,3) NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (store_id, order_id)  REFERENCES orders (store_id, id)  ON DELETE CASCADE,
  FOREIGN KEY (store_id, coupon_id) REFERENCES coupons (store_id, id) ON DELETE CASCADE
);
CREATE INDEX coupon_redemptions_phone_idx ON coupon_redemptions (store_id, coupon_id, customer_phone);

-- يُستدعى بعد إدراج البنود في نفس الـ transaction. قفل صف الكوبون يمنع تجاوز الحدود
CREATE FUNCTION app.apply_coupon(p_order uuid, p_code text) RETURNS numeric
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  s uuid := app.current_store_id();
  o record;
  c coupons%ROWTYPE;
  v_subtotal numeric;
  v_discount numeric(14,3);
BEGIN
  SELECT customer_phone, shipping_fee INTO o FROM orders
  WHERE id = p_order AND store_id = s AND status = 'pending' AND coupon_id IS NULL FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'order cannot take a coupon' USING ERRCODE = 'P1002';
  END IF;

  UPDATE coupons SET used_count = used_count + 1
  WHERE store_id = s AND code = p_code::citext AND is_active
    AND (starts_at IS NULL OR starts_at <= now())
    AND (ends_at IS NULL OR ends_at > now())
    AND (max_uses IS NULL OR used_count < max_uses)
  RETURNING * INTO c;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'coupon not valid' USING ERRCODE = 'P1002';
  END IF;

  SELECT COALESCE(sum(quantity * unit_price), 0) INTO v_subtotal FROM order_items WHERE order_id = p_order;
  IF v_subtotal < c.min_subtotal OR
     (c.max_uses_per_phone IS NOT NULL AND c.max_uses_per_phone <=
       (SELECT count(*) FROM coupon_redemptions
        WHERE store_id = s AND coupon_id = c.id AND customer_phone = o.customer_phone)) THEN
    RAISE EXCEPTION 'coupon conditions not met' USING ERRCODE = 'P1002';
  END IF;

  v_discount := CASE WHEN c.type = 'percent' THEN round(v_subtotal * c.value / 100, 3)
                     ELSE LEAST(c.value, v_subtotal) END;
  UPDATE orders SET coupon_id = c.id, discount_amount = v_discount,
                    total_amount = v_subtotal + o.shipping_fee - v_discount
  WHERE id = p_order;
  INSERT INTO coupon_redemptions (order_id, store_id, coupon_id, customer_phone, discount)
  VALUES (p_order, s, c.id, o.customer_phone, v_discount);
  RETURN v_discount;
END $$;

-- إلغاء الطلب يعيد استخدام الكوبون
CREATE FUNCTION app.release_coupon() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
BEGIN
  DELETE FROM coupon_redemptions WHERE order_id = NEW.id;
  IF FOUND THEN
    UPDATE coupons SET used_count = used_count - 1 WHERE id = NEW.coupon_id;
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER orders_release_coupon AFTER UPDATE OF status ON orders
  FOR EACH ROW WHEN (NEW.status = 'cancelled' AND OLD.status <> 'cancelled')
  EXECUTE FUNCTION app.release_coupon();

REVOKE ALL ON FUNCTION app.apply_coupon(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.apply_coupon(uuid, text) TO app_user;

-- used_count لا يكتبه التطبيق
GRANT SELECT, DELETE ON coupons TO app_user;
GRANT INSERT (store_id, code, type, value, min_subtotal, max_uses, max_uses_per_phone, starts_at, ends_at, is_active)
  ON coupons TO app_user;
GRANT UPDATE (code, type, value, min_subtotal, max_uses, max_uses_per_phone, starts_at, ends_at, is_active)
  ON coupons TO app_user;
GRANT SELECT ON coupon_redemptions TO app_user;

ALTER TABLE coupons            ENABLE ROW LEVEL SECURITY;
ALTER TABLE coupon_redemptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY coupons_tenant ON coupons
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());
CREATE POLICY redemptions_tenant ON coupon_redemptions FOR SELECT USING (store_id = app.current_store_id());
CREATE POLICY coupons_admin ON coupons TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY redemptions_admin ON coupon_redemptions FOR SELECT TO app_admin USING (true);

-- migrate:down
DROP TRIGGER orders_release_coupon ON orders;
DROP FUNCTION app.release_coupon();
DROP FUNCTION app.apply_coupon(uuid, text);
DROP TABLE coupon_redemptions;
ALTER TABLE orders DROP COLUMN discount_amount;
ALTER TABLE orders DROP COLUMN coupon_id;
DROP TABLE coupons;
