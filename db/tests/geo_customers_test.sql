-- اختبار بيانات المواقع وعزل العملاء. يُشغَّل بعد الـ migrations والـ seeds
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000e1', 'e1@test.local', 'E', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000e1', '00000000-0000-0000-0000-0000000000e1');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000e1', '10000000-0000-0000-0000-0000000000e1', 'E', 'store-e'),
  ('20000000-0000-0000-0000-0000000000e2', '10000000-0000-0000-0000-0000000000e1', 'F', 'store-f');

SET LOCAL ROLE app_user;

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM countries;
  IF n <> 8 THEN RAISE EXCEPTION 'countries: %', n; END IF;
  SELECT count(*) INTO n FROM governorates;
  IF n <> 132 THEN RAISE EXCEPTION 'governorates: %', n; END IF;
  SELECT count(*) INTO n FROM cities;
  IF n <> 1105 THEN RAISE EXCEPTION 'cities: %', n; END IF;
  SELECT count(*) INTO n FROM governorates g
  WHERE NOT EXISTS (SELECT 1 FROM cities c WHERE c.governorate_id = g.id);
  IF n <> 0 THEN RAISE EXCEPTION 'governorates without cities: %', n; END IF;

  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000e1', true);
  INSERT INTO customers (store_id, email, full_name, password_hash)
  VALUES ('20000000-0000-0000-0000-0000000000e1', 'same@test.local', 'x', 'x');
  BEGIN
    INSERT INTO customers (store_id, email, full_name, password_hash)
    VALUES ('20000000-0000-0000-0000-0000000000e1', 'SAME@test.local', 'x', 'x');
    RAISE EXCEPTION 'duplicate email in one store accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;

  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000e2', true);
  SELECT count(*) INTO n FROM customers;
  IF n <> 0 THEN RAISE EXCEPTION 'foreign customers visible'; END IF;
  INSERT INTO customers (store_id, email, full_name, password_hash)
  VALUES ('20000000-0000-0000-0000-0000000000e2', 'same@test.local', 'x', 'x');
END $$;
ROLLBACK;
\echo 'geo and customers tests passed'
