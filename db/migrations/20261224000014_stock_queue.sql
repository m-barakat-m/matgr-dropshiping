-- حجز المخزون ذرياً، وإرجاعه عند الإلغاء، ومنع تكرار الطلب من الطابور

-- migrate:up
ALTER TABLE orders ADD COLUMN idempotency_key text;
ALTER TABLE orders ADD COLUMN stock_restored_at timestamptz;
CREATE UNIQUE INDEX orders_idempotency_uq ON orders (store_id, idempotency_key);

-- UPDATE شرطي يقفل صف المتغير: طلبان على آخر قطعة لا ينجح منهما إلا واحد
CREATE FUNCTION app.reserve_stock() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
BEGIN
  UPDATE product_variants SET stock = stock - NEW.quantity
  WHERE id = NEW.variant_id AND product_id = NEW.product_id AND store_id = NEW.store_id
    AND stock >= NEW.quantity;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'out of stock: variant %', NEW.variant_id USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER order_items_reserve BEFORE INSERT ON order_items
  FOR EACH ROW EXECUTE FUNCTION app.reserve_stock();

CREATE FUNCTION app.restore_stock() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
BEGIN
  IF OLD.stock_restored_at IS NOT NULL AND NEW.status NOT IN ('cancelled', 'returned', 'refunded') THEN
    RAISE EXCEPTION 'cannot reopen an order whose stock was restored' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.status IN ('cancelled', 'returned') AND OLD.stock_restored_at IS NULL THEN
    UPDATE product_variants v SET stock = v.stock + i.qty
    FROM (SELECT variant_id, sum(quantity) AS qty FROM order_items
          WHERE order_id = NEW.id AND variant_id IS NOT NULL GROUP BY variant_id) i
    WHERE v.id = i.variant_id;
    NEW.stock_restored_at := now();
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_restock BEFORE UPDATE OF status ON orders
  FOR EACH ROW EXECUTE FUNCTION app.restore_stock();

-- migrate:down
DROP TRIGGER orders_restock ON orders;
DROP TRIGGER order_items_reserve ON order_items;
DROP FUNCTION app.restore_stock();
DROP FUNCTION app.reserve_stock();
DROP INDEX orders_idempotency_uq;
ALTER TABLE orders DROP COLUMN stock_restored_at;
ALTER TABLE orders DROP COLUMN idempotency_key;
