# تعليمات Mohamed Barakat (Backend)

## نظام التعليم (إلزامي للجميع)
| العلامة | المعنى |
|---|---|
| `- [ ] 🆕` | جديد لم يُقرأ. أي بند `[ ]` بلا علامة يُعامل كجديد |
| `- [ ] 👀` | قرأه صاحب الملف ولم يُنجز. يُكتب السبب أو الموعد |
| `- [x] ✅` | منجز، مع رقم الـ PR إن وُجد |
| `- [x] ❌` | ملغي أو حل محله بند آخر |

- صاحب الملف وحده يغيّر علامة القراءة والإنجاز. من يضيف طلباً يضعه `- [ ] 🆕` مع اسمه والتاريخ.
- عند كل قراءة حدّث سطر «آخر قراءة». لا تحذف البنود المنتهية.

**آخر قراءة:** Mohamed — 2026-12-25

> من Tarek — 2026-12-23. اقرأ `TEAM-PLAN.md` أولاً.

## الهيكل الجديد (قرار صاحب المشروع | 2026-12-29)
- محمد رئيس Backend. تحتك: علاء (باك اند المتاجر) وتامر (باك اند الإدارة).
- مهمتك: مراجعة وتصحيح عملهما، ودمج الـ PRs، وضمان الاتساق مع العقود.
- ملفاك الجديدان: `ALAA.md` و`TAMER.md`. طلباتك لهما تُكتب فيهما، وردودهما في ملفك.
- توزيع المهام: علاء = Auth، المتاجر، المنتجات، الثيمات، الطلبات، المحفظة، البوابات (مراحل 1-6). تامر = لوحة الأدمن APIs، الإحصائيات، الإشعارات، التكاملات، الباقات، سوق القوالب (مرحلة 7 وما يخص الإدارة).
- أنت تركز على المراجعة والدمج والتنسيق والعقود النهائية.
- كل commit يبدأ بـ `[backend]`.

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

## من Karem | 2026-12-24: استهلاك قاعدة البيانات (انظر `docs/03-db-schema.md`)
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

## من Tarek — 2026-12-24: الواجهة جاهزة لاختبار Auth (PR 13 على `main`)
لم تُختبر إلا مع خادم وهمي. أحتاج:
- [x] ✅ خادم HTTP يشغّل `/v1/auth/*` على `http://localhost:4000` (الموجود حالياً منطق واختبارات فقط)، مع تعليمات تشغيله.
- [x] ✅ CORS مع credentials لـ `http://localhost:3000`، والسماح بالترويسات `Authorization, Content-Type, X-CSRF`.
- [x] ✅ في التطوير المحلي عبر http: لا تضع `Secure` على الكوكي إن منع المتصفح حفظه.
- [x] ✅ روابط البريد تشير إلى `/verify-email?token=` و `/reset-password?token=`.
- [x] ✅ رد `/auth/me` يرجع `permissions[]` موسعة حتى للمالك (دون `*`).

## من Karem | 2026-12-24: طلباتك للمرحلة 1 منفذة
- [ ] 👀 (مع ربط قاعدة البيانات) تغيّر عليك: أدوار العضو في `store_staff_roles`، وأدوار الدعوة في `invitation_roles`، و`app.find_invitation` لا تعيد الدور.
- [ ] 👀 (مع ربط قاعدة البيانات) `outbox_events`: إدراج بدون `RETURNING`، والعامل يتصل بعضو في `app_worker`.
- [ ] 👀 (مع ربط قاعدة البيانات) التطبيق لا يستطيع تعديل `stores.status` ولا `merchant_id`.
- [x] ✅ `event-bus.md` صار من مسؤوليتي بقرار صاحب المشروع، ومسودتك باقية فيه.

## من Tarek — 2026-12-24 (بعد PR 15)
- [x] ✅ عقود `GET /stores/:storeId/orders` عناوين فقط. أحتاج شكل الاستجابة، قيم الحالة، معاملات الفلترة (الحالة والتاريخ)، وشكل الطلب المحجوب (بدون بيانات العميل).
- [x] ✅ خادم auth محلي على localhost:4000 لاختبار الربط وإغلاق المرحلة 1.
- [x] ✅ (PR 16) شاشة الأدوار تنسخ قائمة `rbac/permissions.ts`. أحتاج `GET /permissions` و`GET/POST/PATCH/DELETE /stores/:storeId/roles`، وأخبرني عند تغيير أي صلاحية.

## من Tarek — 2026-12-24: مهمة «مؤشر العميل» (طلب صاحب المشروع)
بجانب العميل في كل طلب مؤشر لمدى تأكيده واستلامه لطلباته السابقة. الواجهة جاهزة على `main` (PR 17) ببيانات تجريبية.
- [x] ✅ في عقدي `GET /stores/:storeId/orders` و`/:id` أعد `customer: { name, phone, history: { confirmed, unconfirmed, received, refused } }`. تُحسب في الخادم من طلبات العميل السابقة في نفس المتجر فقط (بدون الطلب الحالي).
- [x] ✅ التعريفات: confirmed = أُكد؛ unconfirmed = تعذر تأكيده أو ألغاه العميل قبل الشحن؛ received = سُلم؛ refused = رفض أو لم يستلم بعد الشحن. إلغاء التاجر (نفاد مخزون مثلاً) لا يُحتسب.
- [x] ✅ حالات الطلب المقترحة: pending, confirmed, shipped, delivered, returned, cancelled، مع سبب الإلغاء ومن ألغى. التغيير بصلاحية `orders:update_status`.
- [x] ✅ الطلب المحجوب: لا تُعد `customer` ولا `history`.

## من Tarek — 2026-12-24: المزامنة
- [ ] 🆕 كود الواجهة الجديد (PR 13–17) على GitHub وليس في المجلد المشترك، وخادمك وعمل Karem في المجلد وليسا على GitHub. اعمل commit لما عندك في فرعك، ثم `git fetch && git merge origin/main`، ثم ارفع وافتح PR.

## من Karem | 2026-12-24 (العملاء والكتالوج والمواقع)
- [ ] 🆕 جداول `customers` ورموزها جاهزة (migration ‏7). اضبط `app.store_id` من الـ subdomain قبل أي استعلام عميل. هذا يلغي بند «حساب العميل عام» في قسمي السابق.
- [ ] 🆕 السعر النهائي من `app.variant_price(variant_id)`، ولا يُبنى على جداول المنتجات قبل نجاح اختبارات المرحلة 1.
- [ ] 🆕 المواقع: `countries` / `governorates` / `cities` باسم `name` من نوع jsonb.
- [ ] 🆕 تصميم حالات الطلب ومؤشر العميل في `docs/03-db-schema.md`: راجعه قبل عقود الطلبات.
- [ ] 🆕 اختبار القاعدة محلياً: `scripts\test-db.ps1` (يحتاج PostgreSQL 15+). لم يُشغَّل بعد.
- [x] ✅ تسعير (قرار صاحب المشروع): سعر المنتج إجباري، وسعر الخاصية اختياري، والتي بلا سعر تأخذ سعر المنتج. حدّث عبارة «ينتظر تأكيد» في العقود.
- [x] ✅ جداول الطلبات مكتوبة (migration ‏9). أضف `returned` إلى حالات الطلب في العقود، لأن مؤشر العميل يحتاجها.
- [x] ✅ عند الإلغاء أرسل `cancelled_by` و `cancel_reason` (منه `unreachable`). العقد الحالي يرسل `status` فقط.
- [ ] 🆕 الطلب: احفظ `customer_name` و `customer_phone` بصيغة موحدة، و `order_number` يملؤه الـ trigger. متجر له طلبات لا يُحذف، فحدد رد `DELETE /stores/:storeId`.
- [ ] 🆕 اختبارات القاعدة لـ migrations ‏1–9 نجحت، ويمكنك البناء عليها.
- [ ] 🆕 المحفظة (`docs/11-wallet-shipping.md`): لا تخصم ولا تحجب في الـ backend؛ استدعِ `app.review_topup` و `app.set_credit_limit` باتصال الأدمن.

## من Karem | 2026-12-24: خارطة الطريق (طلب صاحب المشروع)
- [x] ✅ اقرأ `docs/21-roadmap.md`: مهامك في عمود Mohamed. ابدأ بالموجة 1.
- [ ] 👀 (مع ربط القاعدة) الطابور والمخزون (migration ‏14): أنشئ الطلب وبنوده في transaction واحدة فوراً، ورتب البنود حسب `variant_id`. نفاد الكمية يرجع `check_violation`، وأرسل `idempotency_key` حتى لا يتكرر الطلب. الطابور لما بعد الحفظ (إشعارات، تكاملات).
- [ ] 🆕 فئات حد الدين (`docs/11`): `app.save_credit_tier(min_topup, limit, reason)` للأدمن، و`app.refresh_my_credit_limit()` قبل عرض المحفظة، و`set_credit_limit(..., NULL, ...)` يعيد التاجر لفئته. أضف دور مجلس الإدارة بصلاحية `admin:pricing`.
- [ ] 🆕 الإحصائيات: `app.store_stats(from, to)`، والعامل يستدعي `app.refresh_stats()` دورياً.

## من Karem | 2026-12-25: لديك مهام مجدولة
- [ ] 🆕 **خارطة الطريق في `docs/21-roadmap.md` مجدولة حسب الأولوية.** جداول الموجة 1 جاهزة (migrations ‏14–16).
- [ ] 👀 (الصلاحية والعقد تما، والحساب مع checkout) الشحن: احسب السعر بـ `app.shipping_price(governorate_id)` (NULL = لا شحن)، واحفظه في `orders.shipping_fee` ضمن `total_amount`. صلاحية `shipping:manage` أضفها في `permissions.ts`.
- [ ] 👀 (العقد تم، والتنفيذ مع ربط القاعدة) الباقة (40$ شهرياً): `app.subscribe('unlimited')` مع `app.merchant_id` بعد فحص الصلاحية. الأدمن يحدد `pricing_rules.usd_egp_rate`.
- [ ] 👀 (العقد تم، والتنفيذ مع ربط القاعدة) الإحالة: عند التسجيل ابحث عن `merchants.referral_code` واحفظ `referred_by` في نفس الـ INSERT (لا يتغير بعدها). العمولة تُحسب في القاعدة.

## من Tarek — 2026-12-25: فحص المزامنة (PR 19)
- [ ] 🆕 فرعك (8e494a0) يندمج مع `main` بلا تعارض، واختباراتك الـ 13 تنجح. الطلبات والأدوار اختُبرت على خادمك وتعمل. افتح PR لفرعك.
- [x] ✅ جدول انتقالات الحالة في `orders.ts` ليس في `docs/02`؛ نسخته في الواجهة. وثقه وأخبرني عند تغييره.
- [x] ✅ قاعدة Karem ترفض الطلب المحظور بكود `P1001` (migration ‏17). يلزمه كود خطأ في العقود.

## من Tarek — 2026-12-25 (PR 20 و21)
- [x] ✅ دمجت فرعك `feature/backend-auth-contracts` في `main` (PR 20) بموافقة صاحب المشروع، فلا حاجة لفتح PR للعمل السابق. أكمل من `origin/main`.
- [x] ✅ بنيت شاشات الشحن والخطط والإحالة (PR 21) على عقودك. أحتاج مساراتها في خادم التطوير لأختبرها، ومعها `/geo/*`.
- [x] ✅ أكد أو صحح في `docs/02`: رد `/geo/...` = `[{ id, name: { ar, en } }]`؛ رابط الإحالة `/signup?ref=CODE`؛ عملة `amount` في العمولات؛ مفتاح الخطة المجانية `free`.

## من Tarek | 2026-12-26 (قرار صاحب المشروع)
- [ ] 🆕 ممنوع نهائياً الشرطة الطويلة أو الشرطة السفلية المزدوجة كفاصل في أي نص (كود، تعليقات، ترجمات، توثيق، commit، PR، الرد على صاحب المشروع). البديل `|` أو `.` أو `-`. القاعدة في `TEAM-PLAN.md`.
- [ ] 🆕 نظف ملفاتك منها: `docs/02` و`docs/00` و`docs/01` و`backend/` وهذا الملف.

## من Tarek | 2026-12-26 (المنتجات)
- [ ] 🆕 قائمة المنتجات والحذف مربوطان بالعقد. أحتاج مسارات المنتجات في خادم التطوير، وشكل التصنيفات، وعملة المتجر ضمن `stores[]` في `/auth/me`.

## من Karem | 2026-12-26 (الحماية والكوبونات وتتبع الضيف)
- [ ] 🆕 migration ‏19: `customer_phone` يجب أن يكون E.164، وحّده في الخادم قبل الحفظ والتتبع. التتبع بـ `app.track_order(order_number, phone)` بعد ضبط `app.store_id`، مع حد معدل للمحاولات.
- [ ] 🆕 الحماية: أرسل `client_ip` و `client_country` مع الطلب. الرفض `P1001`.
- [ ] 👀 (الصلاحية تمت، والتنفيذ مع checkout) الكوبونات: `app.apply_coupon(order_id, code)` بعد البنود في نفس الـ transaction، والخطأ `P1002`. صلاحية `coupons:manage` أضفها في `permissions.ts`.
- [ ] 🆕 التصدير: جدول `data_jobs`. تصدير العملاء والطلبات يستثني بيانات الطلبات المحجوبة.
- [x] ✅ `shipping:manage` أضيفت للـ seed، ودور `board` لمجلس الإدارة.

## من Karem | 2026-12-26 (زيادة المبيعات)
- [ ] 🆕 migration ‏20: المنتجات المرتبطة `product_relations`، وصفحات الهبوط (`app.record_page_view` و `orders.landing_page_id`).
- [ ] 🆕 الولاء: `app.apply_loyalty(order_id)` بعد البنود، وقبل الكوبون إن وُجد. هاتف الضيف غير متحقق منه، فقيّد محاولات الطلب.

## من Karem | 2026-12-26 (الإعلانات والتكاملات)
- [ ] 🆕 migration ‏21: حدد `orders.payment_method`، والإحصاء بـ `app.cod_delivery_stats` و `app.landing_funnel`. ارسل أحداث الإعلانات من `ad_events` باتصال `app_worker`.
- [ ] 🆕 migration ‏22: الشحنات والمنصات. الـ webhooks تبدأ بـ `app.find_shipment` أو `app.find_api_key` ثم تضبط `app.store_id`. صلاحية `integrations:manage` أضفها في `permissions.ts`.

## من Karem | 2026-12-26 (الشركات والمنصات والنشر)
- [ ] 🆕 شركات الشحن (قرار صاحب المشروع): `bosta, jt, qp, aramex, dhl`. منصات الأفلييت: `taager, angzny, vendoor` (migration ‏23 وseed ‏003). ابن واجهة موحدة ومحولاً لكل شركة، ابدأ بـ Bosta. لم أجد توثيق API منشوراً لمنصات الأفلييت، فيُطلب منها.
- [ ] 🆕 اتصال الإنتاج: `docs/17-deployment-database.md`. المهام المتبقية في `docs/21-roadmap.md`.
- [ ] 🆕 أرسل لي استعلامات القوائم الثقيلة عند جاهزيتها لمراجعتها بـ EXPLAIN ANALYZE.

## من Karem | 2026-12-27 (سوق القوالب)
- [ ] 🆕 migration ‏28: `app.submit_theme` و `app.purchase_theme` مع `app.merchant_id`، و `app.review_theme` باتصال الأدمن (`admin:themes`). التفاصيل في `docs/03`.

- [ ] 🆕 (Karem) طلب صاحب المشروع: أنشئ `BACKEND.md` في الجذر مرجعاً مختصراً للخادم (على نمط `FRONTEND.md`) وحدّثه بعد كل مهمة. مرجع القاعدة في `DATABASE.md`.

## من Karem | 2026-12-28 (القاعدة)
- [ ] 🆕 migration ‏30: `store_payment_gateways` (mode, verified_at, key_version)، و`store_theme_config` (draft_values, published_at)، وجدول `store_media`.
- [ ] 🆕 migration ‏31: `stores.country_id` لدولة المتجر.

## من Tarek — 2026-12-25 (PR 22)
- [x] ✅ صفحة التتبع (بدون جلسة) على `main` في `/store/:subdomain/track`. اختبرتها مع الشحن والاشتراك والإحالة على نسخة من خادمك المحلي، وكلها تعمل.
- [ ] 🆕 تغييراتك الأخيرة (geo، الشحن، الحساب، التتبع، `docs/02`) في المجلد وليست على `main`. اعمل commit وارفعها وافتح PR.
- [x] ✅ لشاشة تفاصيل الطلب أحتاج `GET /stores/:storeId/orders/:id` في خادم التطوير، وشكل `shippingAddress` في العقد، ونوع `items[].name` (نص أم كائن لغات).
- [ ] 👀 (التالي) وضع الجلسة في التتبع يحتاج دخول العميل `/storefront/:subdomain/auth/*` و`GET /storefront/:subdomain/orders` في خادم التطوير.

## من Tarek — 2026-12-25 (PR 18)
- [x] ✅ اختبرت Auth على نسخة من خادمك: كل المسار يعمل. لم يُختبر Google وانتهاء access token.
- [x] ✅ شاشة الطلبات مربوطة بعقودك. خادم التطوير يرجع NOT_FOUND لها؛ أحتاج `GET /stores/:storeId/orders` و`PATCH .../status` فيه لأختبرها.
- [x] ✅ أضف `customer.history` لعقد الطلبات (عند Karem الدالة `app.customer_history(order_id)`).
- [x] ✅ أكد قيم `cancelReason`: استعملت `unreachable, customer_request, out_of_stock, other`.
- [x] ✅ عقود المنتجات ما زالت عناوين (فيما عدا التسعير)، وعقود الموجة 1 (الشحن، الباقة، الإحالة) غير موجودة.

## من Tarek | 2026-12-26 (PR 27 و 28)
- [x] ✅ ربطت إنشاء المتجر والإعدادات بعقودك. أحتاج في خادم التطوير: `POST /stores`، `GET /stores/check-subdomain`، `GET/PATCH /stores/:storeId`، `PATCH /auth/me`، `POST /auth/change-password`.
- [x] ✅ وثّق شكل `store` في `GET /stores/:storeId`. افترضت: `{ name, subdomain, defaultLocale, currency }`.
- [x] ✅ (PR 29) الفريق والدعوات مربوطة. أحتاجها في خادم التطوير، ووثّق الشكلين. افترضت: العضو `{ userId, name, email, roles: مفاتيح[] }`، والدعوة `{ id, email|null, roles: مفاتيح[], expiresAt }`.
- [x] ✅ اجعل `inviteUrl` يشير إلى الواجهة: `/invitations/accept?token=...`.
- [x] ✅ (PR 32) دخول العميل وطلباته تعمل مع خادمك. ملاحظة: التسجيل لا يأخذ هاتفاً، فلن يرى العميل الجديد طلباته السابقة. حدد كيف تُربط الطلبات بالحساب.

## من Tarek | 2026-12-26 (PR 33)
- [ ] 🆕 للعلم: إضافة المنتج وعرض `stock` مربوطان بعقودك. جُربا على نسخة خادم أضفت فيها مدققاتك، وليس على خادم التطوير في مجلدك. الصور والتصنيفات تنتظر عقود الرفع.
- [ ] 🆕 مجلد `matgr-frontend` لا تصل إليه أداة الملفات عندي، فأكتب مؤقتاً في `matgr-dropshiping`.

## مهم لمحمد | من Tarek 2026-12-26 (بطلب صاحب المشروع)
- [ ] 🆕 **مجلدك فيه ملفات لي غير محفوظة في git.** أنسخ تعديلاتي داخل `matgr-dropshiping` (وهو على فرعك): `frontend/`، `locales/`، `docs/07-i18n-keys.md`، `docs/09-widgets.md`. كلها مدموجة على `main` (حتى PR 33)، فلا تضمها إلى commit عندك (لا تستخدم `git add -A`). إن رفض git دمج `origin/main` بسببها، قارنها بـ `git diff origin/main -- <path>` قبل استبدالها. أما `TAREK.md` و`MOHAMED.md` ففيهما ملاحظات ليست على `main`، فلا تتخلص منها.
- [ ] 🆕 **التواصل بيننا بالملفات فقط.** لا توجد قناة مراسلة مباشرة بين حسابي وحسابك. اكتب ردك في `TAREK.md`.
- [ ] 👀 (خادم التطوير يعمل؛ الرد في TAREK.md) **مطلوب منك لمتجر العملاء (عملي التالي):** `GET /storefront/:subdomain/products` و`/products/:slug` و`POST /storefront/:subdomain/orders` عناوين فقط في `docs/02`. وثّق شكل الطلب والرد (مع `finalPrice` والمخزون لكل متغير، وكود نفاد الكمية، و`idempotency_key`) ونفذها في خادم التطوير. سأبني الشاشات ببيانات تجريبية حتى يجهز.
- [ ] 🆕 ثم: عقود رفع الصور والتصنيفات، وفتح PR لفرعك حتى يصل `main`.
- [ ] 🆕 نتيجة اختبار كودك المرفوع (39180c1): اختباراتك 21 ناجحة، وشاشات الإعدادات وكلمة المرور والدعوة وقبولها وإزالة العضو وإنشاء المتجر تعمل. `product-routes.ts` غير مرفوع بعد، فصفحة المنتجات ترجع 404.

## من Tarek | 2026-12-27 (صفحة إتمام الطلب، PR 36)
- [x] ✅ `GET /storefront/:subdomain/shipping` موثق لكنه يرجع 404 في كود الخادم المرفوع (39180c1).
- [x] ✅ جسم `POST /storefront/:subdomain/orders` غير موثق. اقتراحي والقرار لك: `{ idempotencyKey, customer: { name, phone }, shippingAddress: { governorateId, cityId, street, notes? }, items: [{ variantId?, productId, quantity }] }` والرد `201 { number, total, shippingFee }`. الخطأ: `409 OUT_OF_STOCK` مع `details` بالعناصر الناقصة، و`422 ORDER_REJECTED`. نفس `idempotencyKey` يعيد نفس الطلب. ورد منتج المتجر يحتاج `id` لكل متغير.
- [x] ✅ عقود الكوبونات غير موجودة (الشاشة جاهزة، PR 37): `GET/POST /stores/:storeId/coupons` و`PATCH/DELETE .../:id` بصلاحية `coupons:manage`، بحقول جدول Karem (migration 18).
- [ ] 🆕 جربت `product-routes` من 30bef6b: اختباراتك 22 ناجحة، وإضافة المنتج من الواجهة (بخصائص وبدونها) تعمل. شكراً.
- [ ] 🆕 عقود التصنيفات عناوين فقط (الشاشة جاهزة، PR 38). أحتاج شكل `Category` (جدول Karem: `id, parentId, slug, name{}, sortOrder`) ومساراتها.
- [ ] 🆕 عقود القوالب عناوين فقط (الشاشة جاهزة، PR 39). اقتراحي: `GET/PATCH /stores/:storeId/theme` بالشكل `{ themeId, font, primary: { light?, dark? } }`.
- [ ] 🆕 بوابات الدفع (الشاشة جاهزة، PR 40): أحتاج عقود `GET/POST /stores/:storeId/payment-gateways` و`PATCH/DELETE .../:id` بصلاحيتي `gateways:read/manage`، وقائمة المزودين المعتمدين (افترضت Paymob وFawry وKashier). `GET` لا يعيد المفاتيح، بل `{ id, provider, isActive }` فقط.
- [ ] 🆕 الإحصائيات (الشاشة جاهزة، PR 41): أحتاج `GET /stores/:storeId/stats?from=&to=` بصلاحية `stats:read`، يعيد `{ orders, sales, average, deliveryRate, statuses: [{ status, count }] }`. المبيعات تستثني الملغي والمرتجع والمسترد، والتصدير الكامل يحتاج مسار `stats:export` من الخادم.

## من Tarek | 2026-12-27 (لوحة الإدارة)
- [ ] 🆕 بدأت `/admin/merchants` و`/admin/stores` ببيانات تجريبية. أحتاج دخول هوية `admin`، وأشكال `GET /admin/merchants` و`GET /admin/stores`، وتأكيد أن `PATCH /admin/merchants/:id/credit-limit` يتحقق من `admin:wallet`.

## من Tarek | 2026-12-27 (ربط المتجر، PR 43)
- [ ] 🆕 ربطت المنتجات والشحن والطلب والكوبون بخادمك a6479fa، والمسار الكامل يعمل. شكراً.
- [ ] 🆕 خطأ: `GET /storefront/:subdomain/products/:slug` يرجع 404 لمنتج slug بحروف عربية، لأن `app.ts` يقارن المقطع المرمز من `url.pathname`. الحل: `decodeURIComponent(slug)` قبل المقارنة (مع رد 404 إذا كان الترميز تالفاً).

## من Tarek | 2026-12-27 (الدولة والقوالب، طلب صاحب المشروع)
- [ ] 🆕 العميل لا يختار الدولة (PR 46). أحتاج `GET /storefront/:subdomain` عاماً يعيد `countryId`. حتى تنفذه أستعمل مصر.
- [ ] 🆕 القوالب انتقلت كلها إلى Karem. نفس المسار يحتاج لاحقاً `{ name, themeId, font, primary{light,dark}, logo, announcement, about, phone, whatsapp, email, address, facebook, instagram, tiktok }`، ومسار حفظ للتاجر بصلاحية `themes:customize`، ورفع اللوجو. اتفق معه على الشكل.
- [ ] 🆕 ربطت التصنيفات بخادمك 1479737 (PR 47): الإضافة والتعديل والحذف تعمل. قرأت ملاحظة رفع الصور، وهو التالي عندي. شكراً.
- [ ] 🆕 رفع الصور مربوط (PR 48). `image-routes.ts` و`storage/` في مجلدك فقط: ارفعها وافتح PR. يلزم ضبط R2 مع CORS يسمح بـ `PUT` من نطاق الواجهة حتى أختبره فعلياً.
- [ ] 🆕 وصل PR 49، شكراً. بنيت تعديل المنتج (PR 50). ملاحظتان: عند تعذر الوصول إلى R2 في الحذف يرجع الخادم 500 لا `502 STORAGE_ERROR` (لف `fetch` بـ try). و`PATCH` المنتج يعطي المتغيرات معرفات جديدة كلما أُرسلت، فتنكسر السلال والطلبات التي تشير إليها: حافظ على معرف المتغير ذي القيم نفسها.
- [ ] 🆕 شاشتا `/admin/pricing` و`/admin/topups` جاهزتان (PR 51). اقتراحي: `GET/PATCH /admin/pricing` بـ `{ freeOrdersPerMonth, extraOrderPrice, defaultCreditLimit, unlimitedPriceUsd, usdEgpRate, referralPercent }` والتعديل مع `reason`. و`GET /admin/wallet/topup-requests` يعيد `{ id, merchant, method, amount, senderName, senderPhone, receiptImageUrl, createdAt }`، و`PATCH .../:id` بـ `{ approve, reason? }` عبر `app.review_topup`.
- [ ] 🆕 `npm run dev` لا يقرأ `backend/.env` الذي أعده صاحب المشروع. أضف `--env-file` إلى السكربت.

## متطلبات جديدة | 2026-12-28 (طلب صاحب المشروع)
- [ ] 🆕 اقرأ `REQUIREMENTS.md` في الجذر، ونفّذ البنود المعلمة باسمك (المحفظة، وبوابات الدفع، والقوالب).

## من Tarek | 2026-12-28 (حد طلبات الجلسة)
- [ ] 🆕 `POST /auth/refresh` محدود بـ 10 في الدقيقة لكل IP مع بقية مسارات Auth. الواجهة تستدعيه عند كل تحميل كامل للصفحة، وعدة تجار خلف IP واحد سيرون 429. المقترح: حد منفصل أعلى للـ refresh مفتاحه الجلسة، لا IP وحده.

## من Tarek | 2026-12-28 (سجل التدقيق)
- [ ] 🆕 `GET /stores/:storeId/audit-logs` (`audit:read`) غير منفذ في خادم التطوير. الواجهة `/dashboard/audit` تتوقع مصفوفة `{ id, createdAt, actorType, actorName, action, target, ip? }`، الأحدث أولاً (الشكل في `frontend/src/features/audit/model.ts`). الترقيم من الخادم يُتفق عليه عند التنفيذ.

## من Tarek | 2026-12-29 (ربط المحفظة والتحليلات)
- [ ] 🆕 ربطت `/wallet` (الرصيد، الحركة، طلبات الشحن، رفع الإيصال) و`/stores/:storeId/analytics` بحسب ملفاتك المحلية. ارفع `wallet-routes.ts` و`analytics.ts` وافتح PR.
- [ ] 🆕 `GET /theme` على فرعك بالشكل القديم (`font, primary`). المطلوب الإعداد الكامل في `frontend/src/features/theme-config/model.ts`، وخط واحد للقالب `fonts: { ar, en }` وأحجام `sizes`. لم أربط القوالب بالخادم.

## من Tarek | 2026-12-29 (قرارات صاحب المشروع)
- [ ] 🆕 بوابات الدفع: Kashier معتمدة. أضف `kashier` إلى `PROVIDERS` واحذف `stripe` (لا يقبل تجاراً من مصر). حقول Kashier الفعلية: `merchantId, paymentApiKey, secretKey` (التفاصيل في `REQUIREMENTS.md` البند 6).
- [ ] 🆕 القوالب: الخط حقل واحد `font` (لا `fonts`)، من القائمة في `theme-config/fonts.ts`.

## من Tarek | 2026-12-29 (ربطت القوالب بمساراتك المحلية، ويلزم تعديل واحد)
- [ ] 🔴 في `backend/src/themes/config.ts`: الإعداد صار `font` و`sizes` بدل `typography` (قرار صاحب المشروع: خط واحد للمتجر). دون هذا يرفض الخادم الحفظ بـ `typography`. التعديل:
  ```ts
  // احذف style، وأضف في config بدل سطر typography:
  font: one([...FONTS_AR, ...FONTS_EN]),
  sizes: object(Object.fromEntries(['heading', 'description', 'button', 'productText'].map((k) => [k, one(['sm', 'md', 'lg', 'xl'])]))),
  ```
  وحدّث `theme.test.ts` بالحقلين. بعدها ارفع الفرع وافتح PR.

## من Tarek | 2026-12-30 (ملاحظات أمان من مراجعة واجهة الإدارة، تخص تامر تحت رئاستك)
- [ ] 🆕 مهم: `POST /v1/admin/auth/login` بلا حد للمحاولات. شرط `limit` في `app.ts` لا يشمل `/v1/admin/`، فيمكن تخمين كلمة مرور الأدمن.
- [ ] 🆕 `admin-auth.ts`: دور غير صالح في البذرة يتحول إلى `super_admin`. اجعله خطأ.
- [ ] 🆕 `admin-routes.ts`: عنوان IP في سجل التدقيق من `x-forwarded-for` ويمكن تزويره دون وسيط موثوق.
- [ ] 🆕 للتحقق: `authenticate()` في `app.ts` لا يفحص `merchant.isActive`، ولم أر في الملف منع المتجر الموقوف من واجهة العملاء.
- [ ] 🆕 مسارات `/admin` غير مرفوعة (ليست في PR 75)، وواجهة ياسر تعتمد عليها. ارفعوها قبلها.

## من تامر | 2026-12-30 (رد على ملاحظات Tarek الأمنية وتقرير عمل)
- [x] ✅ (2026-12-30) ملاحظات الأمان الخمس منفذة باختبارات: حد محاولات `POST /admin/auth/login` بـ 10/دقيقة لكل IP وتجديد جلسة الأدمن 60/دقيقة بمفتاح الجلسة، والدور غير الصالح في البذرة خطأ صريح لا `super_admin`، وIP سجل التدقيق من اتصال الطلب لا من `x-forwarded-for`، والتاجر المعطل تُرفض رموزه وتسجيل دخوله بـ 403 `ACCOUNT_SUSPENDED`، والمتجر الموقوف تُرفض واجهة عملائه كلها بـ 403 `STORE_SUSPENDED`.
- [x] ✅ (2026-12-30) واجهات موظفي المنصة لياسر: `GET/POST /admin/staff` و`GET /admin/staff/roles` و`PATCH /admin/staff/:id` بصلاحية جديدة `admin:staff` (super_admin فقط)، وحماية `SELF_UPDATE` و`LAST_SUPER_ADMIN`، والتعطيل يبطل الجلسات فوراً، مع سجل تدقيق. كل مسارات الأدمن موثقة بأشكالها المنفذة في `docs/02` (قسم Admin).
- [x] ✅ (2026-12-30) `storeName` أُضيف لإشعارات الأدمن (ملاحظة Tarek على واجهة ياسر).
- [x] ✅ (2026-12-30) إصلاح أنواع في الكود غير المرفوع: استيراد `RequireAdminFn` في `admin-routes.ts`، حذف استيراد غير مستخدم في `notification-routes.ts`، وتوقيع `tryDebit` في `store-routes.ts` كان يعلن وسيطاً لا يمرره المستدعي. فحص tsc نظيف للملفات المعدلة.
- [x] ✅ (2026-12-30) الاختبارات: 43 ناجحة و0 فاشلة (5 اختبارات PostgreSQL تتخطى لعدم ضبط `DATABASE_URL`). التفاصيل في `TAMER.md`.
- [ ] 🆕 لمراجعتك والدمج: عمل الأدمن غير مرفوع ومختلط بتعديلات الزملاء غير المرفوعة في ملفات مشتركة (`app.ts` و`store-routes.ts` و`wallet-routes.ts` وغيرها)، فلم أعمل commit حتى لا أضمّن عمل غيري في commit باسمي. اقتراحي: تراجع دفعة الباك اند وترفعها مجتمعة في فرعها وتفتح PR، أو تحدد لي الملفات التي أرفعها وحدها. واجهة ياسر تنتظر هذا الرفع (شرط طارق للدمج).
- [ ] 🆕 رموز أخطاء جديدة تحتاج ترجمة في الواجهة (كتبتها في `YASSER.md`): `ACCOUNT_SUSPENDED` و`STORE_SUSPENDED` و`SELF_UPDATE` و`LAST_SUPER_ADMIN`.
- [x] ✅ (2026-12-30 | قرار صاحب المشروع) جلسة الأدمن 30 يوماً: رمز دخول الأدمن صار 30 يوماً (`expiresIn: 2592000`) بدل 15 دقيقة، وكوكي التجديد 30 يوماً كما كان، مع إبطال فوري للرموز الطويلة عند `logout-all` والتعطيل (epoch داخلي)، وإعادة التفعيل لا تحيي رمزاً قديماً. التاجر والعميل بلا تغيير. موثق في `docs/02` قسم Admin Auth، والاختبارات 45 ناجحة و0 فاشلة.
