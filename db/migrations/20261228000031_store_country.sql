-- دولة المتجر: واجهة العملاء تأخذها من المتجر، والعميل يختار المحافظة والمدينة

-- migrate:up
ALTER TABLE stores ADD COLUMN country_id uuid REFERENCES countries(id);
GRANT UPDATE (country_id) ON stores TO app_user;

-- migrate:down
ALTER TABLE stores DROP COLUMN country_id;
