# تعليمات علاء (Backend المتاجر)

## نظام التعليم (إلزامي للجميع)
| العلامة | المعنى |
|---|---|
| `- [ ] 🆕` | جديد لم يُقرأ. أي بند `[ ]` بلا علامة يُعامل كجديد |
| `- [ ] 👀` | قرأه صاحب الملف ولم يُنجز. يُكتب السبب أو الموعد |
| `- [x] ✅` | منجز، مع رقم الـ PR إن وُجد |
| `- [x] ❌` | ملغي أو حل محله بند آخر |

- صاحب الملف وحده يغيّر علامة القراءة والإنجاز. من يضيف طلباً يضعه `- [ ] 🆕` مع اسمه والتاريخ.
- عند كل قراءة حدّث سطر «آخر قراءة». لا تحذف البنود المنتهية.
- قاعدة كتابة (قرار صاحب المشروع): ممنوع نهائياً الشرطة الطويلة أو الشرطة السفلية المزدوجة كفاصل في أي نص. البديل `|` أو `.` أو `-`.

**آخر قراءة:** علاء | 2026-12-30

## التكليف (قرار صاحب المشروع | 2026-12-29)
- باك اند المتاجر تحت محمد (الرئيس). مهمتك: Auth & RBAC & Tenancy، المتاجر، المنتجات، الثيمات، الطلبات، المحفظة، بوابات الدفع (مراحل 1-6).
- محمد يراجع ويدمج عملك. طلباته تُكتب هنا، وردودك في `MOHAMED.md`.
- اقرأ `TEAM-PLAN.md` و`docs/02-api-contracts.md` و`docs/03-db-schema.md` قبل أي عمل.
- كل commit يبدأ بـ `[backend]`.

## الحالة
- [x] ✅ اقرأ `TEAM-PLAN.md` و`docs/02` و`docs/03` و`docs/01` و`docs/04` و`REQUIREMENTS.md` و`MOHAMED.md`، وتم استيعاب المعمارية (Shared Schema + `store_id` + RLS، أدوار DB المنفصلة `app_user`/`app_admin`/`app_worker`، عزل `merchant`/`customer`/`admin`، ونظام العقود الموحّد).

## ما تم إنجازه (2026-12-30)
- [x] ✅ فك ترميز الـ `slug` العربي في `GET /v1/storefront/:subdomain/products/:slug` (`backend/src/server/app.ts`) مع إرجاع `404 NOT_FOUND` للترميز التالف، وإضافة اختبار في `backend/src/server/product.test.ts`.
- [x] ✅ فصل حد طلبات `POST /v1/auth/refresh` و`/v1/storefront/:subdomain/auth/refresh` (`backend/src/server/app.ts`) بحد أعلى (60 طلب/دقيقة بمفتاح الجلسة/الـ cookie hash بدلاً من 10/دقيقة لكل IP).
- [x] ✅ معالجة خطأ الشبكة عند حذف صورة من Cloudflare R2 (`backend/src/server/image-routes.ts`) بلف `request_` داخل `try/catch` وإرجاع `502 STORAGE_ERROR` بدلاً من `500`، وإضافة اختبار في `backend/src/server/image.test.ts`.
- [x] ✅ الحفاظ على معرفات المتغيرات (`variants[].id`) عند تنفيذ `PATCH` على المنتج لنفس توليفة القيم (`backend/src/server/product-routes.ts`) لمنع كسر السلال والطلبات المرتبطة، مع اختبار تحقق في `backend/src/server/product.test.ts`.
- [x] ✅ إضافة `webhookUrl` في رد بوابات الدفع (`backend/src/server/settings-routes.ts`) بالشكل `${baseUrl}/webhooks/payment/${storeId}/${provider}` وتحديث الاختبار في `backend/src/server/settings.test.ts`.
- [x] ✅ إضافة تحقق `X-Store-Subdomain` مع `:storeId` وإرجاع `400 TENANT_MISMATCH` عند الاختلاف (`backend/src/server/app.ts`)، وإضافة `X-Store-Subdomain` إلى ترويسات CORS، واختباره في `backend/src/server/app.test.ts`.
- [x] ✅ دعم `referralCode` الاختياري في `POST /v1/auth/register` (`backend/src/server/app.ts`) مع ربط `referredBy` للتاجر الجديد وتجاهل الرموز غير المعروفة، واختباره في `backend/src/server/app.test.ts`.
- [x] ✅ تحديث عقود الـ API في `docs/02-api-contracts.md` بما يطابق التنفيذ الحالي (`webhookUrl` و`X-Store-Subdomain`/`400 TENANT_MISMATCH` وحد طلبات `refresh` و`referralCode` وفك ترميز الـ `slug` العربي و`502 STORAGE_ERROR` و`variants[].id` وتفاصيل `payment-gateways` لمصر).
- [x] ✅ تنظيف كل الشرطات الطويلة من `docs/01-architecture.md` (1) و`docs/02-api-contracts.md` (14) والتحقق من خلو `backend/src/` و`ALAA.md` منها.
- [x] ✅ تشغيل اختبارات الباك اند (`npm test` في `backend/`): 41 اختبار، نجح 39، فشل 0، وتُخطي 2 (اختبارا PostgreSQL لأن `DATABASE_URL` غير مضبوط محلياً).

## الجاري العمل عليه
- [ ] 👀 التحقق الفعلي من المفاتيح مع مزودي الدفع (`POST /stores/:storeId/payment-gateways/:id/verify` لـ Paymob وKashier وFawry) وتنفيذ استقبال الـ Webhooks مع تحقق التوقيع ومنع التكرار (بانتظار مراجعة توثيق المزودين ومفاتيح Sandbox).
- [ ] 👀 ربط مسارات المراحل 1-6 الفعلية بقاعدة البيانات PostgreSQL عبر `db/context.ts` و`app_user` مع RLS (بانتظار ضبط `DATABASE_URL` محلياً وتشغيل اختبارات PostgreSQL التي تم تخطيها).
- [ ] 👀 مراجعة توحيد حقل الخط في القوالب (`fonts: { ar, en }` مقابل `font`): حالياً كل من `backend/src/themes/config.ts` و`frontend/src/features/theme-config/model.ts` واختبارات القوالب تستخدم `fonts: { ar, en }`، لذا لم أغيّره لتجنب كسر الواجهة والاختبارات. بانتظار قرار محمد وطارق.

## المجدول
- [ ] 🆕 تنفيذ مسار استقبال الـ Webhooks لبوابات الدفع (`POST /webhooks/payment/:storeId/:provider`) مع هيكل تحقق التوقيع ومنع التكرار واختباره محلياً.
- [ ] 🆕 ترحيل `password` من `scrypt` المؤقت إلى `Argon2id` وتفعيل Google OAuth الكامل (المرحلة 1).
- [ ] 🆕 تنفيذ `POST /storefront/:subdomain/orders` مع الربط الفعلي بدوال قاعدة البيانات (`app.variant_price` و`app.shipping_price` و`app.apply_coupon` و`app.apply_loyalty`).
- [ ] 🆕 تنظيف الشرطات الطويلة المتبقية في `MOHAMED.md` (بالتنسيق مع محمد).
- [ ] 🆕 تجهيز PR لتعديلات علاء ومراجعته ودمجه بواسطة محمد.

## الملغي أو المستبدل
- [x] ❌ استخدام `stripe` للتجار المصريين (ملغي بقرار صاحب المشروع في `REQUIREMENTS.md` البند 6 لأن Stripe لا يقبل تجاراً من مصر؛ البديل `kashier` و`paymob` و`fawry`).
- [x] ❌ اقتراح حساب العميل العام عبر كل المتاجر (ملغي ومستبدل بقرار صاحب المشروع: حساب العميل خاص بكل متجر ومعزول بـ `store_id`).
- [x] ❌ تعديل `backend/src/themes/config.ts` لإزالة `typography` (غير منطبق على الكود الحالي لأن الحقل الفعلي الآن هو `fonts: { ar, en }` ومتوافق مع الواجهة).

## طلبات من الزملاء
(لا شيء بعد)
