-- بيانات المواقع (عامة، بلا RLS)

-- migrate:up
CREATE TABLE countries (
  id         uuid PRIMARY KEY,
  slug       text NOT NULL UNIQUE,
  name       jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object'),
  iso2       char(2) NOT NULL UNIQUE,
  iso3       char(3) NOT NULL UNIQUE,
  phone_code text NOT NULL,
  latitude   numeric(9,6),
  longitude  numeric(9,6),
  sort_order integer NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true
);

CREATE TABLE governorates (
  id         uuid PRIMARY KEY,
  country_id uuid NOT NULL REFERENCES countries(id),
  slug       text NOT NULL UNIQUE,
  name       jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object'),
  sort_order integer NOT NULL DEFAULT 0,
  is_active  boolean NOT NULL DEFAULT true
);
CREATE INDEX governorates_country_idx ON governorates (country_id);

CREATE TABLE cities (
  id             uuid PRIMARY KEY,
  governorate_id uuid NOT NULL REFERENCES governorates(id),
  slug           text NOT NULL UNIQUE,
  name           jsonb NOT NULL CHECK (jsonb_typeof(name) = 'object'),
  sort_order     integer NOT NULL DEFAULT 0,
  is_active      boolean NOT NULL DEFAULT true
);
CREATE INDEX cities_governorate_idx ON cities (governorate_id);

GRANT SELECT ON countries, governorates, cities TO app_user;
GRANT INSERT, UPDATE ON countries, governorates, cities TO app_admin;

-- migrate:down
DROP TABLE cities, governorates, countries;
