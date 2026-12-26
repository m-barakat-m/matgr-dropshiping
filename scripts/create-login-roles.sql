-- أدوار الدخول لكل بيئة. تُشغَّل مرة بمستخدم superuser، وكلمات المرور لا تُحفظ في Git
--   psql -d matgr -v api_password=... -v admin_password=... -v worker_password=... -f scripts/create-login-roles.sql
\set ON_ERROR_STOP on
CREATE ROLE matgr_api LOGIN PASSWORD :'api_password';
CREATE ROLE matgr_admin_api LOGIN PASSWORD :'admin_password';
CREATE ROLE matgr_worker LOGIN PASSWORD :'worker_password';
GRANT app_user TO matgr_api;
GRANT app_admin TO matgr_admin_api;
GRANT app_worker TO matgr_worker;
