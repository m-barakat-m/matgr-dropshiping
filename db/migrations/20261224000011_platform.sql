-- اللغات والترجمات والثيمات والإشعارات وبوابات الدفع

-- migrate:up
CREATE TABLE locales (
  code      text PRIMARY KEY,
  name      text NOT NULL,
  direction text NOT NULL CHECK (direction IN ('rtl', 'ltr')),
  is_active boolean NOT NULL DEFAULT true
);
INSERT INTO locales (code, name, direction) VALUES ('ar', 'العربية', 'rtl'), ('en', 'English', 'ltr');

CREATE TABLE store_locales (
  store_id    uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  locale_code text NOT NULL REFERENCES locales(code),
  PRIMARY KEY (store_id, locale_code)
);

CREATE TABLE translations (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id    uuid REFERENCES stores(id) ON DELETE CASCADE,  -- NULL = المنصة
  locale_code text NOT NULL REFERENCES locales(code),
  key         text NOT NULL,
  value       text NOT NULL,
  UNIQUE NULLS NOT DISTINCT (store_id, locale_code, key)
);

CREATE TABLE themes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug          text NOT NULL UNIQUE,
  version       text NOT NULL DEFAULT '1.0.0',
  is_active     boolean NOT NULL DEFAULT true,
  config_schema jsonb NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now()
);
INSERT INTO themes (slug) VALUES ('theme-1'), ('theme-2');

CREATE TABLE store_theme_config (
  store_id      uuid PRIMARY KEY REFERENCES stores(id) ON DELETE CASCADE,
  theme_id      uuid NOT NULL REFERENCES themes(id),
  config_values jsonb NOT NULL DEFAULT '{}' CHECK (jsonb_typeof(config_values) = 'object'),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE notifications (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type       text NOT NULL,
  payload    jsonb NOT NULL DEFAULT '{}',
  read_at    timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX notifications_user_idx ON notifications (store_id, user_id, created_at DESC);

-- المفاتيح تُشفَّر في التطبيق قبل التخزين
CREATE TABLE store_payment_gateways (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id             uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  provider             text NOT NULL,
  api_key_encrypted    text NOT NULL,
  api_secret_encrypted text NOT NULL,
  config               jsonb NOT NULL DEFAULT '{}',
  is_active            boolean NOT NULL DEFAULT false,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, provider)
);

CREATE TRIGGER store_theme_config_updated_at BEFORE UPDATE ON store_theme_config
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();
CREATE TRIGGER store_payment_gateways_updated_at BEFORE UPDATE ON store_payment_gateways
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();

GRANT SELECT ON locales, themes TO app_user;
GRANT INSERT, UPDATE ON locales, themes TO app_admin;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['store_locales', 'translations', 'store_theme_config',
                           'notifications', 'store_payment_gateways']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %I TO app_user', t);
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;
-- ترجمات المنصة يقرأها الجميع، ويكتبها الأدمن فقط
CREATE POLICY translations_platform_read ON translations FOR SELECT USING (store_id IS NULL);

-- migrate:down
DROP TABLE store_payment_gateways, notifications, store_theme_config, themes,
  translations, store_locales, locales;
