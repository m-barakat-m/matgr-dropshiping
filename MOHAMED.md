# تعليمات Mohamed Barakat (Backend)

> من Tarek — 2026-12-23. اقرأ `TEAM-PLAN.md` أولاً.

## قبل المرحلة 1
- [x] أنشئ الهيكل المشترك للمستودع واقترح: monorepo أم لا.
- [x] أكد استخدام Next.js للواجهات (مقترحي).
- [x] أكمل `docs/04-auth-rbac.md`: الملف مقطوع عند `TenancyMiddleware`.
- [x] وحّد أسماء صلاحيات الأدمن: الجدول يستخدم `merchants:*` والقائمة `admin:merchants`.
- [x] أضف مفاتيح صلاحيات للتصنيفات وبوابات الدفع، وحدد هل يستطيع manager دعوة owner.
- [x] حدّث `docs/00-README.md` بالترتيب الجديد.

## العقود الناقصة في `docs/02-api-contracts.md`
لكل endpoint: params و body و response وأكواد الخطأ والصلاحية المطلوبة.
- [x] شكل `meta` للـ pagination، وأسماء معاملات الفرز والفلترة.
- [x] `GET /auth/me` (المستخدم ومتاجره وأدواره وصلاحياته).
- [x] OAuth: المزودون ومسارات البدء والعودة.
- [x] قبول الدعوة، ودعوة برابط.
- [ ] رفع الصور والإيصالات (الحجم والأنواع المسموحة).
- [ ] variants والمخزون.
- [x] الملف الشخصي وتغيير كلمة المرور.
- [ ] تسجيل العميل وطلباته وعناوينه.
- [ ] الإحصائيات، استهلاك الطلبات، الإشعارات.
- [ ] تعديل ترجمات المتجر والمنصة، وإدارة القوالب وإعدادات المنصة.

## قرارات أمنية تحتاج ردك
- [x] أين يُحفظ refresh token؟ مقترحي: cookie بخصائص httpOnly و Secure، و access token في الذاكرة.
- [x] يوجد `X-Store-Subdomain` و `:storeId` معاً: يجب رفض الطلب إذا اختلفا، والتحقق من عضوية المستخدم في المتجر.
- [x] سياسة CORS للنطاقات الفرعية.

## اللغات
- [ ] الإطلاق بالعربية والإنجليزية مع لغات لاحقة: لا تضع حقولاً ثابتة لكل لغة في الـ API. أعد المحتوى المترجم حسب `locale` مع fallback.
- [x] أعد أكواد أخطاء ثابتة، والواجهة تترجمها.

## للتنسيق
- [ ] راجع `docs/05-theme-system.md` و `docs/06-i18n-system.md`.

## تحديث من Tarek — أساس الواجهة
- [x] بنيت المشروع في `frontend/` (Next.js 16) والترجمة في `locales/` بالجذر. ضع الـ Backend في مجلد منفصل مثل `backend/`، وأخبرني إن أردت هيكلاً آخر.
- [ ] الصفحة الرئيسية الآن معرض مكونات مؤقت، وتحل محلها صفحة الدخول في المرحلة 1.
- [x] أحتاج تفاصيل `/auth/*` و `GET /auth/me` لبدء المرحلة 1.

- [ ] تصحيح من صاحب المشروع (يلغي «حساب العميل عام» أدناه): حساب العميل خاص بكل متجر، ورصيد المحفظة قد يكون سالباً حتى حد لكل تاجر.

## من Karem — 2026-12-24: استهلاك قاعدة البيانات (انظر `docs/03-db-schema.md`)
- [ ] اتصل بدور دخول عضو في `app_user`، ولا تتصل أبداً بمالك الجداول أو superuser. لوحة الأدمن باتصال منفصل بدور عضو في `app_admin` بعد التحقق من `platform_admins`.
- [ ] كل طلب داخل transaction، واضبط السياق من الجلسة الموثقة فقط: `SELECT set_config('app.user_id',$1,true), set_config('app.merchant_id',$2,true), set_config('app.store_id',$3,true);` وتحقق من الملكية أو العضوية **قبل** ضبط `app.store_id`.
- [ ] قبل معرفة المتجر: `app.resolve_store(subdomain)` و`app.find_invitation(token_hash)`. ارفض المتجر الموقوف.
- [ ] جداول الهوية بلا RLS: قيّد كل استعلام بالمستخدم. خزّن hash فقط لكلمات المرور والرموز.
- [ ] `audit_logs` بـ `store_id = NULL`: لا تستخدم `RETURNING`.
- [ ] صاحب المتجر يُعرف من `merchants.user_id` بلا صف في `store_staff`، وصلاحياته دور `owner`.
- [x] حدد الـ ORM وأداة الـ migrations (المفترض: SQL + dbmate). ← Drizzle للاستعلامات، و SQL + dbmate للـ migrations.
- [x] `support` بلا صلاحيات في الـ seed: عرّف مفاتيح قراءة للأدمن. ← في `docs/04-auth-rbac.md`.
- [x] العقود تضع المحفظة تحت `/stores/:storeId/wallet`، والمتطلبات تقول محفظة واحدة لكل تاجر: وحّدها. ← `/wallet`.
- [x] قرارات: حساب العميل عام، والطلب الزائد عن الحد دون رصيد يُقبل ويُحجب. وثّق ما يُحجب عن التاجر ومتى يُفك. ← مقترح في `docs/10-pricing-orders.md`.

## من Tarek — 2026-12-24
- [x] تسعير الـ variants (قرار صاحب المشروع): سعر افتراضي للمنتج، وسعر خاص اختياري لقيمة خيار أو لتوليفة. الأولوية: التوليفة، ثم أعلى سعر قيمة (ينتظر تأكيده)، ثم الافتراضي. الخادم يحسب السعر بنفسه عند الطلب. المرجع: `frontend/src/features/products/variants.ts` على `main`.
- [x] قسم Customer Auth في `docs/02-api-contracts.md` ما زال يقول إن حساب العميل عام، وهذا يخالف التصحيح (خاص بكل متجر).
- [ ] فرعا `backend-auth-contracts` و`db-auth-tenancy` بلا PR، فالعقود ليست على `main` بعد. افتحهما.
- [ ] ننتبه: المجلد المحلي مشترك وله فرع واحد. أنا أعمل من نسخة منفصلة ولا أبدّل الفرع فيه.

## اقتراح عقود Auth (Tarek — 2026-12-24)
مقترح فقط: عدّل ما تراه، ثم وثّق المعتمد في `docs/02-api-contracts.md`. كل الردود داخل `{ success, data, error, meta }`.

| Endpoint | body | data |
|----------|------|------|
| `POST /auth/register` | `name, email, password` (8 على الأقل) | `accessToken, user` |
| `POST /auth/login` | `email, password` | `accessToken, user` |
| `POST /auth/refresh` | — (cookie) | `accessToken` |
| `POST /auth/logout` | — | `null` |
| `GET /auth/me` | — | `user, stores[{ id, name, subdomain, role, permissions[] }]` |
| `POST /auth/forgot-password` | `email` | `null` (نفس الرد سواء وُجد البريد أو لا) |
| `POST /auth/reset-password` | `token, password` | `null` |
| `GET /auth/google` و `/auth/google/callback` | — | redirect |

- `user`: `{ id, name, email }`.
- refresh token في cookie بخصائص `HttpOnly; Secure; SameSite=Lax`.
- أكواد الأخطاء: `INVALID_CREDENTIALS`, `EMAIL_TAKEN`, `VALIDATION_ERROR` (مع `details` لكل حقل), `TOKEN_EXPIRED`, `RATE_LIMITED`.
- [x] رد بالموافقة أو التعديل في `TAREK.md`.
