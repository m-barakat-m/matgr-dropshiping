-- الطلب الملغي قبل الشحن بلا رسوم: يُرد الرسم والعمولة ولا يُحسب من حد الشهر

-- migrate:up
ALTER TABLE referral_commissions ADD COLUMN reversed_at timestamptz;

-- استرداد العمولة (debit من نوع referral) ليس عملية شراء
DROP TRIGGER wallet_transactions_referral ON wallet_transactions;
CREATE TRIGGER wallet_transactions_referral AFTER INSERT ON wallet_transactions
  FOR EACH ROW WHEN (NEW.type = 'debit' AND NEW.reference_type IN ('order', 'subscription'))
  EXECUTE FUNCTION app.record_referral();

CREATE FUNCTION app.refund_cancelled_order() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  local_created timestamp := NEW.created_at AT TIME ZONE 'Africa/Cairo';
  v_merchant uuid;
  t record;
  c record;
  new_balance numeric;
BEGIN
  SELECT merchant_id INTO v_merchant FROM stores WHERE id = NEW.store_id;
  UPDATE monthly_order_counters SET count = count - 1
  WHERE merchant_id = v_merchant AND count > 0
    AND year = extract(year FROM local_created) AND month = extract(month FROM local_created);

  SELECT id, amount INTO t FROM wallet_transactions
  WHERE reference_type = 'order' AND reference_id = NEW.id AND type = 'debit';
  IF NOT FOUND THEN RETURN NULL; END IF;

  -- العمولة أولاً، حتى لا يصرفها رد الرسم
  SELECT id, referrer_id, amount, paid_at INTO c FROM referral_commissions
  WHERE transaction_id = t.id FOR UPDATE;
  IF FOUND THEN
    IF c.paid_at IS NULL THEN
      DELETE FROM referral_commissions WHERE id = c.id;
    ELSE
      UPDATE referral_commissions SET reversed_at = now() WHERE id = c.id;
      UPDATE wallets SET balance = balance - c.amount, updated_at = now()
      WHERE merchant_id = c.referrer_id RETURNING balance INTO new_balance;
      INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
      VALUES (c.referrer_id, 'debit', c.amount, new_balance, 'referral', c.id);
    END IF;
  END IF;

  UPDATE wallets SET balance = balance + t.amount, updated_at = now()
  WHERE merchant_id = v_merchant RETURNING balance INTO new_balance;
  INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
  VALUES (v_merchant, 'credit', t.amount, new_balance, 'order', NEW.id);
  PERFORM app.unlock_orders(v_merchant);
  RETURN NULL;
END $$;
CREATE TRIGGER orders_refund_fee AFTER UPDATE OF status ON orders
  FOR EACH ROW WHEN (NEW.status = 'cancelled' AND OLD.status <> 'cancelled' AND NEW.shipped_at IS NULL)
  EXECUTE FUNCTION app.refund_cancelled_order();

-- migrate:down
DROP TRIGGER orders_refund_fee ON orders;
DROP FUNCTION app.refund_cancelled_order();
DROP TRIGGER wallet_transactions_referral ON wallet_transactions;
CREATE TRIGGER wallet_transactions_referral AFTER INSERT ON wallet_transactions
  FOR EACH ROW WHEN (NEW.type = 'debit') EXECUTE FUNCTION app.record_referral();
ALTER TABLE referral_commissions DROP COLUMN reversed_at;
