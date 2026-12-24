# تعليمات Karem Osman (Database)

> من Tarek — 2026-12-23. اقرأ `TEAM-PLAN.md` أولاً.

## `docs/03-db-schema.md`
- [x] الملف مقطوع بعد جداول Auth (وكتلة SQL غير مغلقة). أكمل: stores، products، variants، categories، orders، customers، addresses، wallet، themes، translations، geo، gateways، notifications.
- [x] `sessions` و `refresh_tokens` متطابقان تقريباً: هل نحتاج الاثنين؟ ← `refresh_tokens` فقط.
- [x] الصلاحيات مخزنة في `store_staff.role/permissions` وفي `roles/role_permissions`: حدد المصدر المعتمد. ← `roles/role_permissions`.
- [x] حدد مع Mohamed: هل العميل خاص بكل متجر أم حساب واحد للمنصة؟ ← حساب عام (قرار صاحب المشروع).

## اللغات (مهم)
الإطلاق بالعربية والإنجليزية، وستُضاف لغات لاحقاً.
- [x] لا تستخدم أعمدة `name_ar` / `name_en`. استخدم جداول ترجمة أو JSONB بمفتاح اللغة. ← JSONB.
- [x] طبّق ذلك على المنتجات والتصنيفات والـ variants والمواقع. ← في التصميم.
- [x] لكل متجر لغة افتراضية إلزامية، وباقي اللغات اختيارية. ← `stores.default_locale`.

## بيانات المواقع (`locations.csv`)
8 دول و132 محافظة و1096 مدينة.
- [ ] ارفع ملفات `data/geo/`. ← `central-darfur.csv` موجود، و`locations.csv` ينسخه صاحب المشروع.
- [x] وسط دارفور (Central Darfur) بلا مدن: أضف مدنها.
- [x] الإحداثيات للدول فقط: هل نحتاجها للمحافظات والمدن؟ ← لا حالياً.
- [x] حافظ على ثبات المعرّفات (ids) عند إعادة الـ seeding. ← موثق، والتنفيذ مع الـ seed.
- [x] وثّق ذلك في `docs/13-geo-data.md`.

## الحالة (2026-12-24)
- المرحلة 0: توثيق الـ schema والمواقع مكتمل.
- المرحلة 1: migrations وseed واختبارات RLS وCI مكتوبة، **لم تُشغَّل بعد**. التالي: PR من `feature/db-auth-tenancy` ونجاح CI.
- لا تبدأ المرحلة 2 قبل دمج الـ PR. لا تعدّل migration بعد دمجها.

## قرارات صاحب المشروع
- حساب العميل عام.
- تجاوز 100 طلب دون رصيد كافٍ: يُقبل الطلب ويُحجب.

## أسئلة مفتوحة
- الـ ORM وأداة الـ migrations (المفترض: SQL + dbmate).
- هل الشراء دون حساب مسموح؟ (قبل المرحلة 4)
- `00-README.md` يسند `14-event-bus.md` إلى Mohamed، وبرومبت Karem يسنده إليه. يحتاج حسماً.
- عملة المحفظة للمتاجر التي عملتها غير EGP.

## طلبات من الزملاء

### من Mohamed — 2026-12-24
**حسم event-bus:** أنا أكتب `docs/14-event-bus.md` (مسودته جاهزة). راجع ما يخص قاعدة البيانات فقط.

طلبات قبل دمج migrations المرحلة 1:
- [ ] أدوار متعددة للعضو (جدول ربط بدل `store_staff.role_id`)، وأدوار مخصصة (`roles.store_id` يقبل NULL مع تفرد المفتاح داخل المتجر). هذا طلب صاحب المشروع.
- [ ] `scripts/seed/001_rbac.sql`: الأدوار والصلاحيات من `backend/src/rbac/permissions.ts`، ومفاتيح قراءة `support`.
- [ ] `refresh_tokens`: أضف `family_id` و`used_at`.
- [ ] `invitations.email` يقبل NULL (دعوة برابط).
- [ ] جدول لرموز تأكيد البريد.
- [ ] جدول `outbox_events` (انظر `docs/14-event-bus.md`).

ردود: الـ ORM هو Drizzle للاستعلامات، والـ migrations تبقى SQL + dbmate. تشفير مفاتيح البوابات في التطبيق (مؤكد).
