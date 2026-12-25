-- الأساس: الإضافات، أدوار قاعدة البيانات، دوال السياق

-- migrate:up
CREATE EXTENSION IF NOT EXISTS citext;

-- أدوار على مستوى الـ cluster، وأدوار تسجيل الدخول تُنشأ لكل بيئة خارج Git
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_user') THEN
    CREATE ROLE app_user NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'app_admin') THEN
    CREATE ROLE app_admin NOLOGIN;
  END IF;
END $$;
GRANT app_user TO app_admin;

CREATE SCHEMA app;
GRANT USAGE ON SCHEMA app TO app_user;

CREATE FUNCTION app.current_user_id() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT NULLIF(current_setting('app.user_id', true), '')::uuid $$;

CREATE FUNCTION app.current_merchant_id() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT NULLIF(current_setting('app.merchant_id', true), '')::uuid $$;

CREATE FUNCTION app.current_store_id() RETURNS uuid LANGUAGE sql STABLE AS
$$ SELECT NULLIF(current_setting('app.store_id', true), '')::uuid $$;

CREATE FUNCTION app.set_updated_at() RETURNS trigger LANGUAGE plpgsql AS
$$ BEGIN NEW.updated_at := now(); RETURN NEW; END $$;

-- migrate:down
DROP SCHEMA app CASCADE;
DROP EXTENSION citext;
