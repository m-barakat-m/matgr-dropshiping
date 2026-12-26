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
INSERT INTO roles (id, store_id, key, scope) VALUES
  ('30000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-00000000000b', 'b-only', 'store');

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

  SELECT count(*) INTO n FROM roles WHERE key = 'b-only';
  IF n <> 0 THEN RAISE EXCEPTION 'foreign custom role visible'; END IF;

  UPDATE stores SET name = 'hacked' WHERE subdomain = 'store-b';
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 0 THEN RAISE EXCEPTION 'cross-tenant update succeeded'; END IF;

  BEGIN
    UPDATE stores SET status = 'active' WHERE subdomain = 'store-a';
    RAISE EXCEPTION 'app changed store status';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO store_staff (store_id, user_id)
    VALUES ('20000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000a');
    RAISE EXCEPTION 'cross-tenant insert succeeded';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  INSERT INTO store_staff (id, store_id, user_id)
  VALUES ('40000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a',
          '00000000-0000-0000-0000-00000000000b');

  BEGIN
    INSERT INTO store_staff_roles (store_id, staff_id, role_id)
    VALUES ('20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a',
            '30000000-0000-0000-0000-00000000000b');
    RAISE EXCEPTION 'foreign role assigned';
  EXCEPTION WHEN check_violation THEN NULL;
  END;

  INSERT INTO store_staff_roles (store_id, staff_id, role_id)
  SELECT '20000000-0000-0000-0000-00000000000a', '40000000-0000-0000-0000-00000000000a', id
  FROM roles WHERE key IN ('accountant', 'warehouse_staff') AND store_id IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  IF n <> 2 THEN RAISE EXCEPTION 'multiple roles failed, got %', n; END IF;

  INSERT INTO roles (id, store_id, key, scope)
  VALUES ('30000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-00000000000a', 'custom', 'store');
  BEGIN
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT '30000000-0000-0000-0000-00000000000a', id FROM permissions WHERE key = 'admin:wallet';
    RAISE EXCEPTION 'custom role got admin permission';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  INSERT INTO invitations (store_id, token_hash, expires_at)
  VALUES ('20000000-0000-0000-0000-00000000000a', 'link-token', now() + interval '1 day');

  BEGIN
    INSERT INTO outbox_events (type, store_id)
    VALUES ('store.created', '20000000-0000-0000-0000-00000000000b');
    RAISE EXCEPTION 'cross-tenant event accepted';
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
