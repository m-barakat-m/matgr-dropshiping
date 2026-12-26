-- اختبار الإعلانات والإحصاءات والتكاملات
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000ab', 'i@test.local', 'I', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000ab', '00000000-0000-0000-0000-0000000000ab');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000ab', '10000000-0000-0000-0000-0000000000ab', 'I', 'store-i'),
  ('20000000-0000-0000-0000-0000000000ac', '10000000-0000-0000-0000-0000000000ab', 'J', 'store-j');
INSERT INTO carriers (key, name) VALUES ('test_carrier', 'Test');

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000ab';
  o uuid := '90000000-0000-0000-0000-0000000000ab';
  r record;
  n integer;
BEGIN
  PERFORM set_config('app.store_id', s::text, true);
  INSERT INTO orders (id, store_id, order_number, customer_name, customer_phone, total_amount, currency, shipping_address)
  VALUES (o, s, 0, 'x', '+201000000000', 10, 'EGP', '{}');
  UPDATE orders SET status = 'shipped' WHERE id = o;
  UPDATE orders SET status = 'delivered' WHERE id = o;
  SELECT * INTO r FROM app.cod_delivery_stats(current_date - 2, current_date + 2);
  IF r.delivered <> 1 OR r.delivery_rate <> 100 THEN RAISE EXCEPTION 'cod stats: %', r; END IF;

  INSERT INTO ad_events (store_id, order_id, provider, event_name, event_id) VALUES (s, o, 'meta', 'Purchase', 'e1');
  BEGIN
    INSERT INTO ad_events (store_id, order_id, provider, event_name, event_id) VALUES (s, o, 'meta', 'Purchase', 'e1');
    RAISE EXCEPTION 'duplicate ad event';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  INSERT INTO shipments (store_id, order_id, carrier_key, tracking_number) VALUES (s, o, 'test_carrier', 'T1');
  BEGIN
    INSERT INTO shipments (store_id, order_id, carrier_key, tracking_number) VALUES (s, o, 'test_carrier', 'T2');
    RAISE EXCEPTION 'two active shipments';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  INSERT INTO store_api_keys (store_id, name, key_hash) VALUES (s, 'k', 'hash-1');

  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000ac', true);
  SELECT count(*) INTO n FROM shipments;
  IF n <> 0 THEN RAISE EXCEPTION 'foreign shipments visible'; END IF;
  SELECT count(*) INTO n FROM app.find_shipment('test_carrier', 'T1') WHERE store_id = s;
  IF n <> 1 THEN RAISE EXCEPTION 'find_shipment'; END IF;
  SELECT count(*) INTO n FROM app.find_api_key('hash-1') WHERE store_id = s;
  IF n <> 1 THEN RAISE EXCEPTION 'find_api_key'; END IF;
END $$;
ROLLBACK;
\echo 'integrations tests passed'
