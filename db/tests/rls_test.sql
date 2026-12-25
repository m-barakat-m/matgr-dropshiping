-- يُشغَّل بمستخدم superuser بعد الـ migrations والـ seed، ولا يترك بيانات
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local', 'A', 'x'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local', 'B', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a'),
  ('10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-00000000000a', 'A', 'store-a'),
  ('20000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-00000000000b', 'B', 'store-b');

SET LOCAL ROLE app_user;

DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM stores;
  IF n <> 0 THEN RAISE EXCEPTION 'no context must see 0 stores, got %', n; END IF;

  SELECT count(*) INTO n FROM app.resolve_store('STORE-B');
  IF n <> 1 THEN RAISE EXCEPTION 'resolve_store failed'; END IF;

  PERFORM set_config('app.store_id', '20000000-0000-0000-0000-00000000000a', true);
  SELECT count(*) INTO n FROM stores;
  IF n <> 1 THEN RAISE EXCEPTION 'store context must see 1 store, got %', n; END IF;

  UPDATE stores SET name = 'hacked' WHERE subdomain = 'store-b';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'cross-tenant update succeeded'; END IF;

  BEGIN
    INSERT INTO store_staff (store_id, user_id, role_id)
    SELECT '20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a', id
    FROM roles WHERE key = 'staff';
    RAISE EXCEPTION 'cross-tenant insert succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-00000000000a', true);
  BEGIN
    INSERT INTO stores (merchant_id, name, subdomain)
    VALUES ('10000000-0000-0000-0000-00000000000a', 'x', 'admin');
    RAISE EXCEPTION 'reserved subdomain accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
END $$;
ROLLBACK;
\echo 'RLS tests passed'
