-- المتاجر والموظفون والأدوار المخصصة والدعوات وسجل التدقيق + RLS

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

ALTER TABLE roles ADD CONSTRAINT roles_store_fk FOREIGN KEY (store_id) REFERENCES stores(id) ON DELETE CASCADE;

CREATE TABLE store_staff (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id    uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invited_by  uuid REFERENCES users(id) ON DELETE SET NULL,
  invited_at  timestamptz NOT NULL DEFAULT now(),
  accepted_at timestamptz,
  UNIQUE (store_id, user_id),
  UNIQUE (store_id, id)
);
CREATE INDEX store_staff_user_idx ON store_staff (user_id);

CREATE TABLE store_staff_roles (
  store_id uuid NOT NULL,
  staff_id uuid NOT NULL,
  role_id  uuid NOT NULL REFERENCES roles(id),
  PRIMARY KEY (staff_id, role_id),
  FOREIGN KEY (store_id, staff_id) REFERENCES store_staff (store_id, id) ON DELETE CASCADE
);
CREATE INDEX store_staff_roles_role_idx ON store_staff_roles (role_id);

CREATE TABLE invitations (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  email      citext,  -- NULL لدعوة برابط
  token_hash text NOT NULL UNIQUE,
  status     text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'revoked', 'expired')),
  invited_by uuid REFERENCES users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (store_id, id)
);
CREATE UNIQUE INDEX invitations_pending_uq ON invitations (store_id, email) WHERE status = 'pending';

CREATE TABLE invitation_roles (
  store_id      uuid NOT NULL,
  invitation_id uuid NOT NULL,
  role_id       uuid NOT NULL REFERENCES roles(id),
  PRIMARY KEY (invitation_id, role_id),
  FOREIGN KEY (store_id, invitation_id) REFERENCES invitations (store_id, id) ON DELETE CASCADE
);
CREATE INDEX invitation_roles_role_idx ON invitation_roles (role_id);

-- لا يُسند إلا دور نظام أو دور يخص نفس المتجر
CREATE FUNCTION app.check_role_store() RETURNS trigger LANGUAGE plpgsql AS
$$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.roles r
                 WHERE r.id = NEW.role_id AND r.scope = 'store'
                   AND (r.store_id IS NULL OR r.store_id = NEW.store_id)) THEN
    RAISE EXCEPTION 'role % is not valid for store %', NEW.role_id, NEW.store_id
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER store_staff_roles_check BEFORE INSERT OR UPDATE ON store_staff_roles
  FOR EACH ROW EXECUTE FUNCTION app.check_role_store();
CREATE TRIGGER invitation_roles_check BEFORE INSERT OR UPDATE ON invitation_roles
  FOR EACH ROW EXECUTE FUNCTION app.check_role_store();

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

GRANT SELECT, INSERT, DELETE ON stores TO app_user;
-- الإيقاف ونقل الملكية ليسا من صلاحيات التطبيق
GRANT UPDATE (name, subdomain, logo_url, default_locale, currency, settings) ON stores TO app_user;
GRANT UPDATE ON stores TO app_admin;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON store_staff, store_staff_roles, invitations, invitation_roles TO app_user;
GRANT INSERT, UPDATE, DELETE ON roles, role_permissions TO app_user;
GRANT SELECT, INSERT ON audit_logs TO app_user;

ALTER TABLE stores            ENABLE ROW LEVEL SECURITY;
ALTER TABLE roles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_permissions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_staff       ENABLE ROW LEVEL SECURITY;
ALTER TABLE store_staff_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitations       ENABLE ROW LEVEL SECURITY;
ALTER TABLE invitation_roles  ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs        ENABLE ROW LEVEL SECURITY;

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

CREATE POLICY roles_select ON roles FOR SELECT
  USING (store_id IS NULL OR store_id = app.current_store_id());
CREATE POLICY roles_insert ON roles FOR INSERT WITH CHECK (store_id = app.current_store_id());
CREATE POLICY roles_update ON roles FOR UPDATE
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());
CREATE POLICY roles_delete ON roles FOR DELETE USING (store_id = app.current_store_id());

CREATE POLICY role_permissions_select ON role_permissions FOR SELECT
  USING (EXISTS (SELECT 1 FROM roles r WHERE r.id = role_id));
CREATE POLICY role_permissions_insert ON role_permissions FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM roles r WHERE r.id = role_id AND r.store_id = app.current_store_id())
  AND EXISTS (SELECT 1 FROM permissions p WHERE p.id = permission_id
              AND p.key <> 'store:delete' AND p.key NOT LIKE 'admin:%')
);
CREATE POLICY role_permissions_delete ON role_permissions FOR DELETE USING (
  EXISTS (SELECT 1 FROM roles r WHERE r.id = role_id AND r.store_id = app.current_store_id())
);

CREATE POLICY staff_select ON store_staff FOR SELECT
  USING (store_id = app.current_store_id() OR user_id = app.current_user_id());
CREATE POLICY staff_insert ON store_staff FOR INSERT WITH CHECK (store_id = app.current_store_id());
CREATE POLICY staff_update ON store_staff FOR UPDATE
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());
CREATE POLICY staff_delete ON store_staff FOR DELETE USING (store_id = app.current_store_id());

CREATE POLICY staff_roles_select ON store_staff_roles FOR SELECT USING (
  store_id = app.current_store_id()
  OR EXISTS (SELECT 1 FROM store_staff s WHERE s.id = staff_id AND s.user_id = app.current_user_id())
);
CREATE POLICY staff_roles_insert ON store_staff_roles FOR INSERT WITH CHECK (store_id = app.current_store_id());
CREATE POLICY staff_roles_delete ON store_staff_roles FOR DELETE USING (store_id = app.current_store_id());

CREATE POLICY invitations_tenant ON invitations
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());
CREATE POLICY invitation_roles_tenant ON invitation_roles
  USING (store_id = app.current_store_id()) WITH CHECK (store_id = app.current_store_id());

CREATE POLICY audit_select ON audit_logs FOR SELECT USING (store_id = app.current_store_id());
CREATE POLICY audit_insert ON audit_logs FOR INSERT
  WITH CHECK (store_id IS NULL OR store_id = app.current_store_id());

CREATE POLICY stores_admin           ON stores            TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY roles_admin            ON roles             TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY role_permissions_admin ON role_permissions  TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY staff_admin            ON store_staff       TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY staff_roles_admin      ON store_staff_roles TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY invitations_admin      ON invitations       TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY invitation_roles_admin ON invitation_roles  TO app_admin USING (true) WITH CHECK (true);
CREATE POLICY audit_admin            ON audit_logs        TO app_admin USING (true) WITH CHECK (true);

-- استعلامات ما قبل تحديد المستأجر (SECURITY DEFINER، تعيد أقل قدر من البيانات)
CREATE FUNCTION app.resolve_store(p_subdomain text)
RETURNS TABLE (store_id uuid, status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT s.id, s.status FROM public.stores s WHERE s.subdomain = lower(p_subdomain) $$;

CREATE FUNCTION app.find_invitation(p_token_hash text)
RETURNS TABLE (invitation_id uuid, store_id uuid, email citext)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS
$$ SELECT i.id, i.store_id, i.email FROM public.invitations i
   WHERE i.token_hash = p_token_hash AND i.status = 'pending' AND i.expires_at > now() $$;

REVOKE ALL ON FUNCTION app.resolve_store(text), app.find_invitation(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION app.resolve_store(text), app.find_invitation(text) TO app_user;

-- migrate:down
DROP FUNCTION app.resolve_store(text);
DROP FUNCTION app.find_invitation(text);
DROP TABLE invitation_roles, store_staff_roles;
DROP FUNCTION app.check_role_store();

DROP POLICY role_permissions_select ON role_permissions;
DROP POLICY role_permissions_insert ON role_permissions;
DROP POLICY role_permissions_delete ON role_permissions;
DROP POLICY role_permissions_admin ON role_permissions;
DROP POLICY roles_select ON roles;
DROP POLICY roles_insert ON roles;
DROP POLICY roles_update ON roles;
DROP POLICY roles_delete ON roles;
DROP POLICY roles_admin ON roles;
ALTER TABLE role_permissions DISABLE ROW LEVEL SECURITY;
ALTER TABLE roles DISABLE ROW LEVEL SECURITY;
REVOKE INSERT, UPDATE, DELETE ON roles, role_permissions FROM app_user;
DELETE FROM roles WHERE store_id IS NOT NULL;
ALTER TABLE roles DROP CONSTRAINT roles_store_fk;

-- سياسة stores_select تعتمد على store_staff فتُحذف أولاً
DROP POLICY stores_select ON stores;
DROP TABLE audit_logs, invitations, store_staff, stores;
