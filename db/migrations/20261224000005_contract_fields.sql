-- حقول تطلبها docs/02-api-contracts.md

-- migrate:up
ALTER TABLE users ADD COLUMN locale text NOT NULL DEFAULT 'ar';
ALTER TABLE roles ADD COLUMN name text;  -- للأدوار المخصصة، وأدوار النظام تترجمها الواجهة من key

-- يسمح لـ /auth/me بقراءة أدوار المستخدم المخصصة في كل متاجره
DROP POLICY roles_select ON roles;
CREATE POLICY roles_select ON roles FOR SELECT USING (
  store_id IS NULL
  OR store_id = app.current_store_id()
  OR EXISTS (SELECT 1 FROM store_staff_roles sr
             JOIN store_staff s ON s.id = sr.staff_id
             WHERE sr.role_id = roles.id AND s.user_id = app.current_user_id())
);

-- migrate:down
DROP POLICY roles_select ON roles;
CREATE POLICY roles_select ON roles FOR SELECT
  USING (store_id IS NULL OR store_id = app.current_store_id());
ALTER TABLE roles DROP COLUMN name;
ALTER TABLE users DROP COLUMN locale;
