-- الموجة 2: حظر الطلبات الوهمية والبلدان، ومهام الاستيراد والتصدير

-- migrate:up
ALTER TABLE orders ADD COLUMN client_ip inet;
ALTER TABLE orders ADD COLUMN client_country char(2);  -- ISO2 من عنوان الزائر، يحدده الخادم

CREATE TABLE store_blocked_phones (
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  phone      text NOT NULL,
  reason     text,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (store_id, phone)
);
CREATE TABLE store_blocked_ips (
  store_id   uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  ip_range   cidr NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (store_id, ip_range)
);
CREATE TABLE store_blocked_countries (
  store_id uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  iso2     char(2) NOT NULL CHECK (iso2 ~ '^[A-Z]{2}$'),
  PRIMARY KEY (store_id, iso2)
);

CREATE FUNCTION app.check_blocked() RETURNS trigger LANGUAGE plpgsql AS
$$
BEGIN
  IF EXISTS (SELECT 1 FROM public.store_blocked_phones
             WHERE store_id = NEW.store_id AND phone = NEW.customer_phone)
     OR EXISTS (SELECT 1 FROM public.store_blocked_ips
                WHERE store_id = NEW.store_id AND NEW.client_ip <<= ip_range)
     OR EXISTS (SELECT 1 FROM public.store_blocked_countries
                WHERE store_id = NEW.store_id AND iso2 = NEW.client_country) THEN
    RAISE EXCEPTION 'order blocked' USING ERRCODE = 'P1001';
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER orders_block BEFORE INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION app.check_blocked();

-- الملفات تعالج في الخلفية
CREATE TABLE data_jobs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  store_id    uuid NOT NULL REFERENCES stores(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES users(id),
  kind        text NOT NULL CHECK (kind IN ('orders_export', 'customers_export', 'products_export', 'products_import')),
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'done', 'failed')),
  file_url    text,
  result_url  text,
  errors      jsonb NOT NULL DEFAULT '[]',
  created_at  timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
CREATE INDEX data_jobs_store_idx ON data_jobs (store_id, created_at DESC);
CREATE INDEX data_jobs_pending_idx ON data_jobs (created_at) WHERE status = 'pending';

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['store_blocked_phones', 'store_blocked_ips', 'store_blocked_countries', 'data_jobs']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY %I ON %I USING (store_id = app.current_store_id()) '
                   'WITH CHECK (store_id = app.current_store_id())', t || '_tenant', t);
    EXECUTE format('CREATE POLICY %I ON %I TO app_admin USING (true) WITH CHECK (true)', t || '_admin', t);
  END LOOP;
END $$;
CREATE POLICY data_jobs_worker ON data_jobs TO app_worker USING (true) WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE
  ON store_blocked_phones, store_blocked_ips, store_blocked_countries TO app_user;
GRANT SELECT ON data_jobs TO app_user;
GRANT INSERT (store_id, user_id, kind, file_url) ON data_jobs TO app_user;
GRANT SELECT, UPDATE ON data_jobs TO app_worker;

-- migrate:down
DROP TRIGGER orders_block ON orders;
DROP FUNCTION app.check_blocked();
DROP TABLE data_jobs, store_blocked_countries, store_blocked_ips, store_blocked_phones;
ALTER TABLE orders DROP COLUMN client_country;
ALTER TABLE orders DROP COLUMN client_ip;
