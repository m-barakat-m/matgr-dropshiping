-- وسائط المتجر: لوجو واحد، وعزل بين المتاجر
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000e5', 'me@test.local', 'M', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000e5', '00000000-0000-0000-0000-0000000000e5');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000e5', '10000000-0000-0000-0000-0000000000e5', 'M', 'store-me'),
  ('20000000-0000-0000-0000-0000000000e6', '10000000-0000-0000-0000-0000000000e5', 'N', 'store-mf');

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000e5';
  n integer;
BEGIN
  PERFORM set_config('app.store_id', s::text, true);
  UPDATE stores SET country_id = (SELECT id FROM countries WHERE slug = 'egypt') WHERE id = s;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 1 THEN RAISE EXCEPTION 'store country not saved'; END IF;
  INSERT INTO store_media (store_id, kind, object_key) VALUES (s, 'logo', 'a'), (s, 'banner', 'b');
  BEGIN
    INSERT INTO store_media (store_id, kind, object_key) VALUES (s, 'logo', 'c');
    RAISE EXCEPTION 'second logo accepted';
  EXCEPTION WHEN unique_violation THEN NULL;
  END;
  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-0000000000e6', true);
  SELECT count(*) INTO n FROM store_media;
  IF n <> 0 THEN RAISE EXCEPTION 'foreign media visible'; END IF;
END $$;
ROLLBACK;
\echo 'store media tests passed'
