# Geo Data

> **المسؤول:** Karem Osman. الـ migration والـ seed مكتوبان.

## المصادر
- `data/geo/locations.csv`: الملف الأصلي، 8 دول و132 محافظة و1096 مدينة.
- `data/geo/central-darfur.csv`: 9 مدن مكملة لوسط دارفور، بأسماء المحليات التسع الواردة في ملف الولاية من UNICEF. الأسماء العربية تحتاج مراجعة بشرية.

الأعمدة: id, parent_id, type, slug, name_ar, name_en, latitude, longitude, ancestor_ids, depth, sort_order, is_active (وفي الأصل created_at و updated_at).

الإجمالي بعد الدمج: 1105 مدن.

## التصميم
- **countries**: id، slug، name jsonb، iso2، iso3، phone_code، latitude، longitude.
- **governorates**: id، country_id، slug، name jsonb، sort_order، is_active.
- **cities**: id، governorate_id، slug، name jsonb، sort_order، is_active.

- `name_ar` و`name_en` يتحولان عند الاستيراد إلى `name = {"ar":..., "en":...}`، فإضافة لغة لا تحتاج عموداً.
- المعرّفات من الملف كما هي، والـ seed يستخدم `ON CONFLICT (id) DO UPDATE`.
- فهرس على `country_id` و`governorate_id`.
- لا إحداثيات للمحافظات والمدن: لا توجد ميزة حالية تحتاجها.
- رموز ISO ومفاتيح الهاتف للدول الثماني تُضاف في الـ seed.

## التحقق بعد الاستيراد
العدد 8 / 132 / 1105، ولا محافظة بلا مدن، ولا أب مفقود.

## التنفيذ
`db/migrations/20261224000008_geo.sql` ثم `scripts/seed/002_geo.sql`، والاختبار في `db/tests/geo_customers_test.sql`.
