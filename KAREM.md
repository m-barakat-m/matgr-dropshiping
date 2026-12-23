# تعليمات Karem Osman (Database)

> من Tarek — 2026-12-23. اقرأ `TEAM-PLAN.md` أولاً.

## `docs/03-db-schema.md`
- [ ] الملف مقطوع بعد جداول Auth (وكتلة SQL غير مغلقة). أكمل: stores، products، variants، categories، orders، customers، addresses، wallet، themes، translations، geo، gateways، notifications.
- [ ] `sessions` و `refresh_tokens` متطابقان تقريباً: هل نحتاج الاثنين؟
- [ ] الصلاحيات مخزنة في `store_staff.role/permissions` وفي `roles/role_permissions`: حدد المصدر المعتمد.
- [ ] حدد مع Mohamed: هل العميل خاص بكل متجر أم حساب واحد للمنصة؟

## اللغات (مهم)
الإطلاق بالعربية والإنجليزية، وستُضاف لغات لاحقاً.
- [ ] لا تستخدم أعمدة `name_ar` / `name_en`. استخدم جداول ترجمة أو JSONB بمفتاح اللغة.
- [ ] طبّق ذلك على المنتجات والتصنيفات والـ variants والمواقع.
- [ ] لكل متجر لغة افتراضية إلزامية، وباقي اللغات اختيارية.

## بيانات المواقع (`locations.csv`)
8 دول و132 محافظة و1096 مدينة.
- [ ] ارفع ملفات `data/geo/`.
- [ ] وسط دارفور (Central Darfur) بلا مدن: أضف مدنها.
- [ ] الإحداثيات للدول فقط: هل نحتاجها للمحافظات والمدن؟
- [ ] حافظ على ثبات المعرّفات (ids) عند إعادة الـ seeding.
- [ ] وثّق ذلك في `docs/13-geo-data.md`.
