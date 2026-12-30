-- رفع قالب، موافقة، سعر، شراء، ومنع الاستخدام دون حق
\set ON_ERROR_STOP on
BEGIN;
INSERT INTO users (id, email, full_name, password_hash) VALUES
  ('00000000-0000-0000-0000-0000000000d7', 'd7@test.local', 'A', 'x'),
  ('00000000-0000-0000-0000-0000000000d8', 'd8@test.local', 'B', 'x');
INSERT INTO merchants (id, user_id) VALUES
  ('10000000-0000-0000-0000-0000000000d7', '00000000-0000-0000-0000-0000000000d7'),
  ('10000000-0000-0000-0000-0000000000d8', '00000000-0000-0000-0000-0000000000d8');
INSERT INTO stores (id, merchant_id, name, subdomain) VALUES
  ('20000000-0000-0000-0000-0000000000d8', '10000000-0000-0000-0000-0000000000d8', 'B', 'store-th');
INSERT INTO wallets (merchant_id, balance) VALUES ('10000000-0000-0000-0000-0000000000d8', 500);

SET LOCAL ROLE app_user;
DO $$
DECLARE
  c jsonb := '{"bg":"#ffffff","surface":"#eeeeee","text":"#000000","text-muted":"#333333","primary":"#111111","on-primary":"#ffffff","border":"#cccccc"}';
  d jsonb;
BEGIN
  d := jsonb_build_object('tokens', jsonb_build_object('light', c, 'dark', c),
                          'layout', '{"nav":"pill","hero":"split","card":"soft"}'::jsonb);
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000d7', true);
  BEGIN
    PERFORM app.submit_theme('bad-theme', jsonb_set(d, '{tokens,light,bg}', '"url(x)"'));
    RAISE EXCEPTION 'unsafe color accepted';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  PERFORM app.submit_theme('my-theme', d);
END $$;

SET LOCAL ROLE app_admin;
DO $$
BEGIN
  PERFORM set_config('app.user_id', '00000000-0000-0000-0000-0000000000d7', true);
  PERFORM app.review_theme(id, true, 100) FROM themes WHERE slug = 'my-theme';
END $$;

SET LOCAL ROLE app_user;
DO $$
DECLARE
  s uuid := '20000000-0000-0000-0000-0000000000d8';
  th uuid;
  n numeric;
BEGIN
  PERFORM set_config('app.store_id', s::text, true);
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000d8', true);
  SELECT id INTO th FROM themes WHERE slug = 'my-theme';
  BEGIN
    INSERT INTO store_theme_config (store_id, theme_id) VALUES (s, th);
    RAISE EXCEPTION 'paid theme used without purchase';
  EXCEPTION WHEN check_violation THEN NULL;
  END;
  PERFORM app.purchase_theme(th);
  INSERT INTO store_theme_config (store_id, theme_id) VALUES (s, th);
  SELECT balance INTO n FROM wallets;
  IF n <> 400 THEN RAISE EXCEPTION 'balance: %', n; END IF;
  PERFORM set_config('app.merchant_id', '10000000-0000-0000-0000-0000000000d7', true);
  SELECT balance INTO n FROM wallets;
  IF n <> 50 THEN RAISE EXCEPTION 'author share: %', n; END IF;
END $$;
ROLLBACK;
\echo 'theme market tests passed'
