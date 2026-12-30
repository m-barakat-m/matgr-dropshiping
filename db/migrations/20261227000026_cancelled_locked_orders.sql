-- الطلب المحجوب الملغي لا يُخصم رسمه، ويبقى محجوباً حتى لا يكشف الإلغاء بيانات العميل

-- migrate:up
CREATE OR REPLACE FUNCTION app.unlock_orders(p_merchant uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  o record;
  v_price numeric;
  unlocked integer := 0;
BEGIN
  SELECT extra_order_price INTO v_price FROM pricing_rules WHERE is_active;
  FOR o IN
    SELECT ord.id FROM orders ord JOIN stores s ON s.id = ord.store_id
    WHERE s.merchant_id = p_merchant AND ord.is_locked AND ord.status <> 'cancelled'
    ORDER BY ord.created_at, ord.order_number
    FOR UPDATE OF ord
  LOOP
    IF COALESCE(v_price, 0) > 0 AND NOT app.try_debit(p_merchant, v_price, o.id) THEN
      EXIT;
    END IF;
    UPDATE orders SET is_locked = false, locked_at = NULL WHERE id = o.id;
    unlocked := unlocked + 1;
  END LOOP;
  RETURN unlocked;
END $$;

-- migrate:down
CREATE OR REPLACE FUNCTION app.unlock_orders(p_merchant uuid) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  o record;
  v_price numeric;
  unlocked integer := 0;
BEGIN
  SELECT extra_order_price INTO v_price FROM pricing_rules WHERE is_active;
  FOR o IN
    SELECT ord.id FROM orders ord JOIN stores s ON s.id = ord.store_id
    WHERE s.merchant_id = p_merchant AND ord.is_locked
    ORDER BY ord.created_at, ord.order_number
    FOR UPDATE OF ord
  LOOP
    IF COALESCE(v_price, 0) > 0 AND NOT app.try_debit(p_merchant, v_price, o.id) THEN
      EXIT;
    END IF;
    UPDATE orders SET is_locked = false, locked_at = NULL WHERE id = o.id;
    unlocked := unlocked + 1;
  END LOOP;
  RETURN unlocked;
END $$;
