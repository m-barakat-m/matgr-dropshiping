-- الشراء دون حساب: توحيد الهاتف، وقت التجهيز، أسباب الإلغاء، وتتبع الطلب

-- migrate:up
ALTER TABLE orders ADD COLUMN processing_at timestamptz;
ALTER TABLE orders ADD CONSTRAINT orders_phone_e164 CHECK (customer_phone ~ '^\+[1-9][0-9]{7,14}$');
ALTER TABLE orders ADD CONSTRAINT orders_cancel_reason_check
  CHECK (cancel_reason IN ('unreachable', 'customer_request', 'out_of_stock', 'other'));

CREATE OR REPLACE FUNCTION app.stamp_order_status() RETURNS trigger LANGUAGE plpgsql AS
$$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    CASE NEW.status
      WHEN 'confirmed'  THEN NEW.confirmed_at := now();
      WHEN 'processing' THEN NEW.processing_at := now();
      WHEN 'shipped'    THEN NEW.shipped_at := now();
      WHEN 'delivered'  THEN NEW.delivered_at := now();
      WHEN 'returned'   THEN NEW.returned_at := now();
      WHEN 'cancelled'  THEN NEW.cancelled_at := now();
      ELSE NULL;
    END CASE;
  END IF;
  RETURN NEW;
END $$;

-- يتطلب رقم الطلب والهاتف معاً، ومحصور بالمتجر الحالي
CREATE FUNCTION app.track_order(p_order_number bigint, p_phone text)
RETURNS TABLE (
  status text, total_amount numeric, currency char(3), created_at timestamptz,
  confirmed_at timestamptz, processing_at timestamptz, shipped_at timestamptz,
  delivered_at timestamptz, returned_at timestamptz, cancelled_at timestamptz, updated_at timestamptz
)
LANGUAGE sql STABLE AS
$$
  SELECT o.status, o.total_amount, o.currency, o.created_at, o.confirmed_at, o.processing_at,
         o.shipped_at, o.delivered_at, o.returned_at, o.cancelled_at, o.updated_at
  FROM public.orders o
  WHERE o.store_id = app.current_store_id()
    AND o.order_number = p_order_number AND o.customer_phone = p_phone
$$;

-- migrate:down
DROP FUNCTION app.track_order(bigint, text);
CREATE OR REPLACE FUNCTION app.stamp_order_status() RETURNS trigger LANGUAGE plpgsql AS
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
ALTER TABLE orders DROP CONSTRAINT orders_cancel_reason_check;
ALTER TABLE orders DROP CONSTRAINT orders_phone_e164;
ALTER TABLE orders DROP COLUMN processing_at;
