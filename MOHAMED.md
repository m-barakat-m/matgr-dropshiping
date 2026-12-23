# تعليمات Mohamed Barakat (Backend)

> من Tarek — 2026-12-23. اقرأ `TEAM-PLAN.md` أولاً.

## قبل المرحلة 1
- [ ] أنشئ الهيكل المشترك للمستودع واقترح: monorepo أم لا.
- [ ] أكد استخدام Next.js للواجهات (مقترحي).
- [ ] أكمل `docs/04-auth-rbac.md`: الملف مقطوع عند `TenancyMiddleware`.
- [ ] وحّد أسماء صلاحيات الأدمن: الجدول يستخدم `merchants:*` والقائمة `admin:merchants`.
- [ ] أضف مفاتيح صلاحيات للتصنيفات وبوابات الدفع، وحدد هل يستطيع manager دعوة owner.
- [ ] حدّث `docs/00-README.md` بالترتيب الجديد.

## العقود الناقصة في `docs/02-api-contracts.md`
لكل endpoint: params و body و response وأكواد الخطأ والصلاحية المطلوبة.
- [ ] شكل `meta` للـ pagination، وأسماء معاملات الفرز والفلترة.
- [ ] `GET /auth/me` (المستخدم ومتاجره وأدواره وصلاحياته).
- [ ] OAuth: المزودون ومسارات البدء والعودة.
- [ ] قبول الدعوة، ودعوة برابط.
- [ ] رفع الصور والإيصالات (الحجم والأنواع المسموحة).
- [ ] variants والمخزون.
- [ ] الملف الشخصي وتغيير كلمة المرور.
- [ ] تسجيل العميل وطلباته وعناوينه.
- [ ] الإحصائيات، استهلاك الطلبات، الإشعارات.
- [ ] تعديل ترجمات المتجر والمنصة، وإدارة القوالب وإعدادات المنصة.

## قرارات أمنية تحتاج ردك
- [ ] أين يُحفظ refresh token؟ مقترحي: cookie بخصائص httpOnly و Secure، و access token في الذاكرة.
- [ ] يوجد `X-Store-Subdomain` و `:storeId` معاً: يجب رفض الطلب إذا اختلفا، والتحقق من عضوية المستخدم في المتجر.
- [ ] سياسة CORS للنطاقات الفرعية.

## اللغات
- [ ] الإطلاق بالعربية والإنجليزية مع لغات لاحقة: لا تضع حقولاً ثابتة لكل لغة في الـ API. أعد المحتوى المترجم حسب `locale` مع fallback.
- [ ] أعد أكواد أخطاء ثابتة، والواجهة تترجمها.

## للتنسيق
- [ ] راجع `docs/05-theme-system.md` و `docs/06-i18n-system.md`.

## تحديث من Tarek — أساس الواجهة
- [ ] بنيت المشروع في `frontend/` (Next.js 16) والترجمة في `locales/` بالجذر. ضع الـ Backend في مجلد منفصل مثل `backend/`، وأخبرني إن أردت هيكلاً آخر.
- [ ] الصفحة الرئيسية الآن معرض مكونات مؤقت، وتحل محلها صفحة الدخول في المرحلة 1.
- [ ] أحتاج تفاصيل `/auth/*` و `GET /auth/me` لبدء المرحلة 1.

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
- [ ] رد بالموافقة أو التعديل في `TAREK.md`.
