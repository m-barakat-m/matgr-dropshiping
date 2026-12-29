-- REQUIREMENTS.md: البنود 6 و10 (بوابات الدفع، مسودة القالب، وسائط المتجر)

-- migrate:up
ALTER TABLE store_payment_gateways ADD COLUMN mode text NOT NULL DEFAULT 'test' CHECK (mode IN ('test', 'live'));
ALTER TABLE store_payment_gateways ADD COLUMN verified_at timestamptz;
ALTER TABLE store_payment_gateways ADD COLUMN key_version integer NOT NULL DEFAULT 1 CHECK (key_version > 0);

-- config_values يبقى المنشور
ALTER TABLE store_theme_config ADD COLUMN draft_values jsonb NOT NULL DEFAULT '{}'
  CHECK (jsonb_typeof(draft_values) = 'object');
ALTER TABLE store_theme_config ADD COLUMN published_at timestamptz;

CREATE TABLE store_media (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('logo', 'banner')),
  object_key text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, object_key)
);
CREATE UNIQUE INDEX store_media_logo_uq ON store_media (store_id) WHERE kind = 'logo';
CREATE INDEX store_media_store_idx ON store_media (store_id, kind, sort_order);

GRANT SELECT, INSERT, UPDATE, DELETE ON store_media TO app_user;
ALTER TABLE store_media ENABLE ROW LEVEL SECURITY;
CREATE POLICY store_media_tenant ON store_media
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());
CREATE POLICY store_media_admin ON store_media TO app_admin USING (true) WITH CHECK (true);

-- migrate:down
DROP TABLE store_media;
ALTER TABLE store_theme_config DROP COLUMN published_at;
ALTER TABLE store_theme_config DROP COLUMN draft_values;
ALTER TABLE store_payment_gateways DROP COLUMN key_version;
ALTER TABLE store_payment_gateways DROP COLUMN verified_at;
ALTER TABLE store_payment_gateways DROP COLUMN mode;
