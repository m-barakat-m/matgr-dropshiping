-- استيراد المواقع (idempotent). يجب تشغيله من جذر المشروع بـ psql
BEGIN;
CREATE TEMP TABLE geo_raw (
  id uuid, parent_id uuid, type text, slug text, name_ar text, name_en text,
  latitude numeric, longitude numeric, ancestor_ids text, depth int, sort_order int,
  is_active boolean, created_at text, updated_at text
) ON COMMIT DROP;

\copy geo_raw FROM 'data/geo/locations.csv' WITH (FORMAT csv, HEADER true, NULL 'NULL')
\copy geo_raw (id, parent_id, type, slug, name_ar, name_en, latitude, longitude, ancestor_ids, depth, sort_order, is_active) FROM 'data/geo/central-darfur.csv' WITH (FORMAT csv, HEADER true, NULL 'NULL')

INSERT INTO countries (id, slug, name, iso2, iso3, phone_code, latitude, longitude, sort_order, is_active)
SELECT g.id, g.slug, jsonb_build_object('ar', g.name_ar, 'en', g.name_en),
       c.iso2, c.iso3, c.phone_code, g.latitude, g.longitude, g.sort_order, g.is_active
FROM geo_raw g
LEFT JOIN (VALUES
  ('egypt', 'EG', 'EGY', '+20'),
  ('saudi-arabia', 'SA', 'SAU', '+966'),
  ('uae', 'AE', 'ARE', '+971'),
  ('jordan', 'JO', 'JOR', '+962'),
  ('iraq', 'IQ', 'IRQ', '+964'),
  ('syria', 'SY', 'SYR', '+963'),
  ('libya', 'LY', 'LBY', '+218'),
  ('sudan', 'SD', 'SDN', '+249')
) AS c(slug, iso2, iso3, phone_code) ON c.slug = g.slug
WHERE g.type = 'country'
ON CONFLICT (id) DO UPDATE SET
  slug = EXCLUDED.slug, name = EXCLUDED.name, latitude = EXCLUDED.latitude,
  longitude = EXCLUDED.longitude, sort_order = EXCLUDED.sort_order, is_active = EXCLUDED.is_active;

INSERT INTO governorates (id, country_id, slug, name, sort_order, is_active)
SELECT id, parent_id, slug, jsonb_build_object('ar', name_ar, 'en', name_en), sort_order, is_active
FROM geo_raw WHERE type = 'governorate'
ON CONFLICT (id) DO UPDATE SET
  country_id = EXCLUDED.country_id, slug = EXCLUDED.slug, name = EXCLUDED.name,
  sort_order = EXCLUDED.sort_order, is_active = EXCLUDED.is_active;

INSERT INTO cities (id, governorate_id, slug, name, sort_order, is_active)
SELECT id, parent_id, slug, jsonb_build_object('ar', name_ar, 'en', name_en), sort_order, is_active
FROM geo_raw WHERE type = 'city'
ON CONFLICT (id) DO UPDATE SET
  governorate_id = EXCLUDED.governorate_id, slug = EXCLUDED.slug, name = EXCLUDED.name,
  sort_order = EXCLUDED.sort_order, is_active = EXCLUDED.is_active;
COMMIT;
