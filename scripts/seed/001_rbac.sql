-- أدوار النظام وصلاحياتها (idempotent)
-- المصدر: backend/src/rbac/permissions.ts و docs/04-auth-rbac.md
BEGIN;

INSERT INTO permissions (key)
SELECT unnest(string_to_array(
  'settings:read settings:update store:delete staff:read staff:invite staff:update staff:remove roles:manage audit:read '
  'products:read products:create products:update products:delete '
  'categories:read categories:create categories:update categories:delete '
  'inventory:read inventory:adjust '
  'orders:read orders:create orders:update orders:update_status orders:cancel orders:refund '
  'customers:read customers:export invoices:print '
  'wallet:read wallet:topup_request gateways:read gateways:manage '
  'stats:read stats:export marketing:manage themes:read themes:customize shipping:manage coupons:manage '
  'admin:merchants admin:stores admin:wallet admin:themes admin:pricing admin:audit '
  'admin:merchants:read admin:stores:read admin:orders:read', ' '))
ON CONFLICT (key) DO NOTHING;

CREATE TEMP TABLE seed_roles (key text, scope text, perms text) ON COMMIT DROP;
INSERT INTO seed_roles VALUES
  ('super_admin', 'platform', '*'),
  ('admin', 'platform', 'admin:merchants admin:stores admin:wallet admin:themes admin:pricing admin:audit'),
  ('support', 'platform', 'admin:merchants:read admin:stores:read admin:orders:read'),
  ('billing_admin', 'platform', 'admin:wallet admin:pricing admin:audit'),
  ('board', 'platform', 'admin:pricing admin:wallet admin:audit'),
  ('owner', 'store', '*'),
  ('general_manager', 'store', '*'),
  ('general_supervisor', 'store', 'settings:read products:read categories:read products:create products:update categories:create categories:update orders:read orders:update orders:update_status customers:read invoices:print inventory:read inventory:adjust orders:create orders:cancel staff:read stats:read'),
  ('supervision_manager', 'store', 'settings:read orders:read orders:update orders:update_status customers:read invoices:print staff:read staff:invite staff:update staff:remove orders:cancel stats:read'),
  ('supervisor', 'store', 'settings:read orders:read orders:update orders:update_status customers:read invoices:print orders:cancel staff:read'),
  ('accounts_manager', 'store', 'settings:read orders:read wallet:read stats:read invoices:print orders:refund wallet:topup_request gateways:read gateways:manage stats:export'),
  ('accountant', 'store', 'settings:read orders:read wallet:read stats:read invoices:print'),
  ('warehouse_manager', 'store', 'settings:read products:read categories:read inventory:read inventory:adjust orders:read invoices:print orders:update_status stats:read'),
  ('warehouse_staff', 'store', 'settings:read products:read categories:read inventory:read inventory:adjust orders:read invoices:print'),
  ('products_manager', 'store', 'settings:read products:read categories:read products:create products:update categories:create categories:update products:delete categories:delete inventory:read stats:read'),
  ('products_officer', 'store', 'settings:read products:read categories:read products:create products:update categories:create categories:update'),
  ('data_analyst', 'store', 'settings:read products:read categories:read orders:read inventory:read stats:read stats:export'),
  ('moderator', 'store', 'settings:read products:read categories:read orders:read orders:create orders:update orders:update_status customers:read'),
  ('media_buyer', 'store', 'settings:read products:read categories:read stats:read marketing:manage'),
  ('viewer', 'store', 'settings:read products:read categories:read orders:read stats:read');

INSERT INTO roles (key, scope)
SELECT key, scope FROM seed_roles
ON CONFLICT (store_id, key) DO NOTHING;

-- إعادة مزامنة صلاحيات أدوار النظام فقط
DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE store_id IS NULL);

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM seed_roles s
JOIN roles r ON r.key = s.key AND r.store_id IS NULL
JOIN permissions p ON
  p.key = ANY (string_to_array(s.perms, ' '))
  OR (s.perms = '*' AND (
        s.key = 'super_admin'
     OR (s.key = 'owner' AND p.key NOT LIKE 'admin:%')
     OR (s.key = 'general_manager' AND p.key NOT LIKE 'admin:%' AND p.key <> 'store:delete')));
COMMIT;
