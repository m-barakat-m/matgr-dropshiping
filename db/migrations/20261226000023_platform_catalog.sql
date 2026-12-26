-- دليل المنصات الخارجية

-- migrate:up
CREATE TABLE external_platforms (
  key       text PRIMARY KEY CHECK (key ~ '^[a-z0-9_]+$'),
  name      text NOT NULL,
  kind      text NOT NULL CHECK (kind IN ('affiliate', 'dropshipping')),
  is_active boolean NOT NULL DEFAULT true,
  UNIQUE (key, kind)
);
ALTER TABLE external_connections ADD CONSTRAINT external_connections_platform_fk
  FOREIGN KEY (platform, kind) REFERENCES external_platforms (key, kind);

GRANT SELECT ON external_platforms TO app_user;
GRANT INSERT, UPDATE ON external_platforms TO app_admin;

-- migrate:down
ALTER TABLE external_connections DROP CONSTRAINT external_connections_platform_fk;
DROP TABLE external_platforms;
