-- المتاجر والموظفون والدعوات وسجل التدقيق + RLS

-- migrate:up
CREATE TABLE stores (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  merchant_id    uuid NOT NULL REFERENCES merchants(id) ON DELETE RESTRICT,
  name           text NOT NULL CHECK (btrim(name) <> ''),
  subdomain      text NOT NULL UNIQUE
    CONSTRAINT stores_subdomain_format CHECK (subdomain ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$')
    CONSTRAINT stores_subdomain_reserved CHECK (subdomain NOT IN ('www', 'api', 'admin', 'app', 'mail', 'static', 'cdn')),
  status         text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  logo_url       text,
  default_locale text NOT NULL DEFAULT 'ar',
  currency       char(3) NOT NULL DEFAULT 'EGP' CHECK (currency ~ '^[A-Z]{3}$'),
  settings       jsonb NOT NULL DEFAULT '{}',
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stores_merchant_idx ON stores (merchant_id);

CREATE TABLE store_staff (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id    uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id     uuid NOT NULL,
  role_scope  text NOT NULL DEFAULT 'store' CHECK (role_scope = 'store'),
  invited_by  uuid REFERENCES users(id) ON DELETE SET NULL,
  invited_at  timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  UNIQUE (store_id, user_id),
  FOREIGN KEY (role_id, role_scope) REFERENCES roles(id, scope)
);
CREATE INDEX store_staff_user_idx ON store_staff (user_id);

CREATE TABLE invitations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  email      citext NOT NULL,
  role_id    uuid NOT NULL,
  role_scope text NOT NULL DEFAULT 'store' CHECK (role_scope = 'store'),
  token_hash text NOT NULL UNIQUE,
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid REFERENCES users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (role_id, role_scope) REFERENCES roles(id, scope)
);
CREATE UNIQUE INDEX invitations_pending_uq ON invitations (store_id, email) WHERE status = 'pending';

-- سجل إلحاقي فقط، بلا FK حتى يبقى بعد حذف المتجر
CREATE TABLE audit_logs (
  id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  store_id    uuid,
  actor_id    uuid,
  actor_type  text NOT NULL CHECK (actor_type IN ('user', 'platform_admin', 'system')),
  action      text NOT NULL,
  target_type text,
  target_id   uuid,
  metadata    jsonb NOT NULL DEFAULT '{}',
  ip          inet,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_store_created_idx ON audit_logs (store_id, created_at DESC);

CREATE TRIGGER stores_updated_at BEFORE UPDATE ON stores
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();
CREATE TRIGGER invitations_updated_at BEFORE UPDATE ON invitations
  FOR EACH ROW EXECUTE FUNCTION app.set_updated_at();

GRANT SELECT, INSERT, UPDATE, DELETE ON stores, store_staff, invitations TO app_user;
GRANT SELECT, INSERT ON audit_logs TO app_user;

ALTER TABLE stores      ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs  ENABLE ROW LEVEL SECURITY;

CREATE POLICY stores_select ON stores FOR SELECT USING (
  id = app.current_store_id()
  OR merchant_id = app.current_merchant_id()
  OR EXISTS (SELECT 1 FROM store_staff s
             WHERE s.store_id = stores.id AND s.user_id = app.current_user_id()
               AND s.accepted_at IS NOT NULL)
);
CREATE POLICY stores_insert ON stores FOR INSERT WITH CHECK (merchant_id = app.current_merchant_id());
CREATE POLICY stores_update ON stores FOR UPDATE
  USING (id = app.current_store_id()) WITH CHECK (id = app.current_store_id());
CREATE POLICY stores_delete ON stores FOR DELETE
  USING (id = app.current_store_id() AND merchant_id = app.current_merchant_id());

CREATE POLICY staff_select ON store_staff FOR SELECT
  USING (store_id = app.current_store_id() OR user_id = app.current_user_id());
CREATE POLICY staff_insert ON store_staff FOR INSERT WITH CHECK (store_id = app.current_store_id());
CREATE POLICY staff_update ON store_staff FOR UPDATE
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());
CREATE POLICY staff_delete ON store_staff FOR DELETE USING (store_id = app.current_store_id());

CREATE POLICY invitations_tenant ON invitations
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());

CREATE POLICY audit_select ON audit_logs FOR SELECT USING (store_id = app.current_store_id());
CREATE POLICY audit_insert ON audit_logs FOR INSERT
  WITH CHECK (store_id IS NULL OR store_id = app.current_store_id());

CREATE POLICY stores_admin      ON stores      TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY staff_admin       ON store_staff TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY invitations_admin ON invitations TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY audit_admin       ON audit_logs  TO app_admin USING (true) WITH CHECK (true);

-- استعلامات ما قبل تحديد المستأجر (SECURITY DEFINER، تعيد أقل قدر من البيانات)
CREATE FUNCTION app.resolve_store(p_subdomain text)
RETURNS TABLE (store_id uuid, status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT s.id, s.status FROM public.stores s WHERE s.subdomain = lower(p_subdomain) $$;

CREATE FUNCTION app.find_invitation(p_token_hash text)
RETURNS TABLE (invitation_id uuid, store_id uuid, email citext, role_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT i.id, i.store_id, i.email, i.role_id FROM public.invitations i
   WHERE i.token_hash = p_token_hash AND i.status = 'pending' AND i.expires_at > now() $$;

REVOKE ALL ON FUNCTION app.resolve_store(text), app.find_invitation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.resolve_store(text), app.find_invitation(text) TO app_user;

-- migrate:down
DROP FUNCTION app.resolve_store(text);
DROP FUNCTION app.find_invitation(text);
-- سياسة stores_select تعتمد على store_staff فتُحذف أولاً
DROP POLICY stores_select ON stores;
DROP TABLE audit_logs, invitations, store_staff, stores;
