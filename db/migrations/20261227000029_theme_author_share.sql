-- صاحب القالب المرفوع يحصل على 50% من كل عملية بيع

-- migrate:up
ALTER TABLE pricing_rules ADD COLUMN theme_author_rate numeric(5,4) NOT NULL DEFAULT 0.50
  CHECK (theme_author_rate BETWEEN 0 AND 1);
ALTER TABLE wallet_transactions DROP CONSTRAINT wallet_transactions_reference_type_check;
ALTER TABLE wallet_transactions ADD CONSTRAINT wallet_transactions_reference_type_check
  CHECK (reference_type IN ('order', 'topup', 'subscription', 'referral', 'theme', 'theme_sale'));

CREATE FUNCTION app.pay_theme_author() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$
DECLARE
  v_author uuid;
  v_share numeric(14,3);
  v_balance numeric;
BEGIN
  SELECT t.owner_merchant_id INTO v_author FROM theme_purchases p
  JOIN themes t ON t.id = p.theme_id WHERE p.id = NEW.reference_id;
  v_share := round(NEW.amount * COALESCE((SELECT theme_author_rate FROM pricing_rules WHERE is_active), 0), 3);
  IF v_author IS NOT NULL AND v_share > 0 THEN
    INSERT INTO wallets (merchant_id) VALUES (v_author) ON CONFLICT DO NOTHING;
    UPDATE wallets SET balance = balance + v_share, updated_at = now()
    WHERE merchant_id = v_author RETURNING balance INTO v_balance;
    INSERT INTO wallet_transactions (merchant_id, type, amount, balance_after, reference_type, reference_id)
    VALUES (v_author, 'credit', v_share, v_balance, 'theme_sale', NEW.reference_id);
    PERFORM app.unlock_orders(v_author);
  END IF;
  RETURN NULL;
END $$;
CREATE TRIGGER wallet_transactions_theme_author AFTER INSERT ON wallet_transactions
  FOR EACH ROW WHEN (NEW.type = 'debit' AND NEW.reference_type = 'theme')
  EXECUTE FUNCTION app.pay_theme_author();

-- migrate:down
DROP TRIGGER wallet_transactions_theme_author ON wallet_transactions;
DROP FUNCTION app.pay_theme_author();
DELETE FROM wallet_transactions WHERE reference_type = 'theme_sale';
ALTER TABLE wallet_transactions DROP CONSTRAINT wallet_transactions_reference_type_check;
ALTER TABLE wallet_transactions ADD CONSTRAINT wallet_transactions_reference_type_check
  CHECK (reference_type IN ('order', 'topup', 'subscription', 'referral', 'theme'));
ALTER TABLE pricing_rules DROP COLUMN theme_author_rate;
