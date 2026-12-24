-- الأدوار والصلاحيات الافتراضية حسب docs/04-auth-rbac.md (idempotent)
BEGIN;
INSERT INTO roles (key, scope) VALUES
  ('super_admin', 'platform'), ('admin', 'platform'), ('support', 'platform'), ('billing_admin', 'platform'),
  ('owner', 'store'), ('manager', 'store'), ('staff', 'store'), ('viewer', 'store')
ON CONFLICT (key) DO NOTHING;

INSERT INTO permissions (key) VALUES
  ('products:read'), ('products:create'), ('products:update'), ('products:delete'),
  ('orders:read'), ('orders:update_status'), ('orders:cancel'), ('orders:refund'),
  ('staff:read'), ('staff:invite'), ('staff:update'), ('staff:remove'),
  ('themes:read'), ('themes:customize'),
  ('wallet:read'), ('wallet:topup_request'),
  ('settings:read'), ('settings:update'),
  ('stats:read'),
  ('admin:merchants'), ('admin:stores'), ('admin:wallet'), ('admin:pricing'), ('admin:audit')
ON CONFLICT (key) DO NOTHING;

-- support بلا صلاحيات إلى أن تُعرّف مفاتيح قراءة للأدمن
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r JOIN permissions p ON
     (r.key = 'super_admin')
  OR (r.key = 'admin'         AND p.key LIKE 'admin:%')
  OR (r.key = 'billing_admin' AND p.key IN ('admin:wallet', 'admin:pricing', 'admin:audit'))
  OR (r.key = 'owner'         AND p.key NOT LIKE 'admin:%')
  OR (r.key = 'manager'       AND (p.key LIKE 'products:%' OR p.key LIKE 'orders:%' OR p.key IN
       ('staff:read', 'staff:invite', 'themes:read', 'themes:customize', 'wallet:read',
        'wallet:topup_request', 'settings:read', 'settings:update', 'stats:read')))
  OR (r.key = 'staff'         AND p.key IN ('products:read', 'products:update', 'orders:read', 'orders:update_status', 'stats:read'))
  OR (r.key = 'viewer'        AND p.key IN ('products:read', 'orders:read', 'stats:read'))
ON CONFLICT DO NOTHING;
COMMIT;
