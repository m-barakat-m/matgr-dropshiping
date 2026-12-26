-- اختبار دليل الشركات والمنصات
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000ad', 'p@test.local', 'P', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000ad', '00000000-0000-0000-0000-0000000000ad');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000ad', '10000000-0000-0000-0000-0000000000ad', 'P', 'store-p');

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000ad';
  n integer;
BEGIN
  SELECT count(*) INTO n FROM carriers WHERE key IN ('bosta', 'jt', 'qp', 'aramex', 'dhl');
  IF n <> 5 THEN RAISE EXCEPTION 'carriers: %', n; END IF;
  SELECT count(*) INTO n FROM external_platforms WHERE kind = 'affiliate';
  IF n <> 3 THEN RAISE EXCEPTION 'affiliate platforms: %', n; END IF;

  PERFORM set_config('app.store_id', s::text, true);
  INSERT INTO external_connections (store_id, kind, platform, credentials_encrypted)
  VALUES (s, 'affiliate', 'taager', 'x');
  BEGIN
    INSERT INTO external_connections (store_id, kind, platform, credentials_encrypted)
    VALUES (s, 'affiliate', 'unknown', 'x');
    RAISE EXCEPTION 'unknown platform accepted';
  EXCEPTION WHEN foreign_key_violation THEN NULL;
  END;
END $$;
ROLLBACK;
\echo 'platform catalog tests passed'
