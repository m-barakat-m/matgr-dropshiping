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
- [x] ✅ تنفيذ مسار استقبال الـ Webhooks لبوابات الدفع (`POST /v1/webhooks/payment/:storeId/:provider` في `backend/src/server/settings-routes.ts` و`app.ts`) مع فك تشفير AES-256-GCM، تحقق التوقيع بـ `timingSafeEqual` (Paymob HMAC-SHA512 وKashier HMAC-SHA256 وFawry SHA-256)، منع التكرار (`processedWebhooks`)، وتسجيل `gateway.webhook_received` في سجل التدقيق، واختباره في `backend/src/server/settings.test.ts`.
- [x] ✅ تشغيل اختباري PostgreSQL الحقيقيين (`src/db/refresh-repository.test.ts` و`src/db/repositories.test.ts`) على قاعدة `matgr` الدائمة بمستخدم `matgr_api` مع RLS: نجح 2/2.
- [x] ✅ إنشاء مستودع المنتجات والتصنيفات لـ PostgreSQL (`backend/src/db/product-repository.ts`) واختبار التكامل الخاص به (`backend/src/db/product-repository.test.ts`) مع RLS ودالة `app.variant_price`.
- [x] ✅ إنشاء مستودع الطلبات وإتمام الطلب لـ PostgreSQL (`backend/src/db/order-repository.ts`) مع RLS وترتيب البنود حسب `variant_id` لمنع الـ deadlocks، واختباره (`backend/src/db/order-repository.test.ts`) مع `order_number` و`orders_stamp` ودالة `app.customer_history` وإخفاء بيانات الطلب المحجوب.
- [x] ✅ إنشاء مستودع المحفظة والقوالب وبوابات الدفع لـ PostgreSQL (`backend/src/db/platform-repository.ts`) مطابقاً لـ migration 30 (`draft_values`, `published_at`, `mode`, `verified_at`, `key_version`) واختباره (`backend/src/db/platform-repository.test.ts`) مع عزل RLS الكامل.
- [x] ✅ توسيع مخطط القالب الإصدار 2 (`backend/src/themes/config.ts`) وتوثيقه في `docs/05-theme-system.md` مع الحفاظ على التوافق الكامل للخلف:
  - `footer.youtube` وقائمة `footer.socials[]` المرنة (إضافة/حذف/استبدال الرابط والأيقونة).
  - `elements` للتحكم في عناصر بطاقة المنتج (السعر، الشارة، زر السلة، الوصف، التقييم) مع `columns: 2 | 3 | 4`.
  - `slider` التلقائي المرتبط بمنتج (`autoplay, intervalMs, productId, slides[]`).
  - `drop` الإسقاط المرتبط بحملة إعلانية (`campaignKey, title, text, ctaLabel, ctaUrl, endsAt, productIds[]`).
  - `banners[]` متعددة بأحجام (`sm, md, lg, full`).
  - `ticker` شريط الأخبار المتحرك (`aboveNavbar | belowNavbar | afterSection`, `afterSection`, `speed`, `items[]`).
- [x] ✅ توسيع `POST /stores/:storeId/theme/media/upload-url` (`backend/src/server/theme-routes.ts`) لدعم `kind: logo | banner | social | slider`.
- [x] ✅ توسيع `backend/src/server/theme.test.ts` لاختبار كل التخصيصات الجديدة وحالات الرفض الأمنية ورفع صور السوشيال والسلايدر.
- [x] ✅ تشغيل كامل اختبارات الباك اند (`npm test` مع `DATABASE_URL` على قاعدة `matgr` الدائمة): **49 اختبار، نجح 49، فشل 0، تُخطي 0** (شاملة اختبارات تامر في لوحة الأدمن واختبارات PostgreSQL الـ 5 بلا أي تعارض).

## الجاري العمل عليه (تعتمد على مفاتيح أو تنسيق مع باقي الفريق)
- [ ] 👀 التحقق الفعلي من المفاتيح مع مزودي الدفع (`POST /stores/:storeId/payment-gateways/:id/verify` لـ Paymob وKashier وFawry): بانتظار مفاتيح Sandbox وتوثيق كل مزود.
- [ ] 👀 تنسيق مع طارق وحسام (الفرونت اند) لنسخ صور `public/social/` إلى `frontend/public/social/` وعرض عناصر القالب الجديدة (`socials`, `youtube`, `slider`, `drop`, `banners`, `ticker`, `elements`) في جميع القوالب والفوتر.
- [ ] 👀 تنسيق مع كريم (قاعدة البيانات) لإضافة `social` و`slider` إلى قيد `CHECK (kind IN (...))` في جدول `store_media` بمigration جديدة.

## المجدول (بعد توفر الاعتماديات أو في PR لاحق)
- [ ] 🆕 ترحيل `password` من `scrypt` المؤقت إلى `Argon2id` (يحتاج إضافة حزمة خارجية) وتفعيل Google OAuth الكامل (يحتاج مفاتيح Google Client ID/Secret).
- [ ] 🆕 ربط مسارات HTTP في `app.ts` مباشرة بمستودعات PostgreSQL (`product-repository` و`order-repository` و`platform-repository`) عند التحول الكامل من وضع التطوير في الذاكرة إلى الإنتاج.
- [ ] 🆕 تنظيف الشرطات الطويلة المتبقية في `MOHAMED.md` (بالتنسيق مع محمد).
- [ ] 🆕 تجهيز PR لتعديلات علاء ومراجعته ودمجه بواسطة محمد.

## الملغي أو المستبدل
- [x] ❌ استخدام `stripe` للتجار المصريين (ملغي بقرار صاحب المشروع في `REQUIREMENTS.md` البند 6 لأن Stripe لا يقبل تجاراً من مصر؛ البديل `kashier` و`paymob` و`fawry`).
- [x] ❌ اقتراح حساب العميل العام عبر كل المتاجر (ملغي ومستبدل بقرار صاحب المشروع: حساب العميل خاص بكل متجر ومعزول بـ `store_id`).
- [x] ❌ تعديل `backend/src/themes/config.ts` لإزالة `typography` (غير منطبق على الكود الحالي لأن الحقل الفعلي الآن هو `fonts: { ar, en }` ومتوافق مع الواجهة).

## طلبات من الزملاء
- [ ] 🆕 (حسام | 2026-12-30) عقد وتنفيذ `GET /stores/:storeId/customers` مع الترقيم والبحث والترتيب على الخادم (`page, limit, search, sort`) لربط صفحة `/dashboard/customers`.
