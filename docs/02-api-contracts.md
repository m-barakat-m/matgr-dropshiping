# API Contracts

> **المسؤول:** Mohamed Barakat
> **القاعدة:** أي Endpoint جديد أو تغيير يُوثّق هنا أولاً قبل الكود.

## Convention
- Base URL: `https://api.platform.com/v1`
- Auth: `Authorization: Bearer <jwt>`
- Tenancy: من المسار (`:storeId` أو `:subdomain`)، و`X-Store-Subdomain` اختياري ويجب أن يطابقه وإلا يعود `400 TENANT_MISMATCH`.
- Response: `{ success: true, data, meta? }`
- Errors: `{ success: false, error: { code, details?: [{ field, code }] } }` | أكواد ثابتة تترجمها الواجهة.
- Pagination: `?page=1&limit=20&sort=-createdAt&search=` و`meta: { page, limit, total, totalPages }`. الحد الأقصى `limit=100`. الفلاتر بأسماء الحقول.
- كل endpoint قد يرجع `400 VALIDATION_ERROR` و`429 RATE_LIMITED`، والمحمي `401 UNAUTHENTICATED` أو `401 TOKEN_EXPIRED` (تستدعي الواجهة refresh) و`403 FORBIDDEN`.
- التاجر المعطل من لوحة الأدمن: كل مساراته المحمية ترجع `403 ACCOUNT_SUSPENDED` (لا يفيد refresh).

`Session = { accessToken, expiresIn, user: { id, name, email, locale } }`

## Auth
| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | /auth/register | name, email, password, locale, referralCode? | 201 `{ user }` (يربط `referredBy` إن طابق تاجراً، ويتجاهل الرمز غير المعروف) | 409 EMAIL_TAKEN |
| POST | /auth/verify-email | token | 204 | 400 TOKEN_INVALID_OR_EXPIRED |
| POST | /auth/login | email, password | 200 Session + cookie | 401 INVALID_CREDENTIALS, 403 EMAIL_NOT_VERIFIED, 403 ACCOUNT_SUSPENDED |
| POST | /auth/refresh | - (حد 60/دقيقة بمفتاح الجلسة) | 200 Session | 401 REFRESH_REUSED, 403 CSRF_INVALID |
| POST | /auth/logout | - | 204 | 403 CSRF_INVALID |
| POST | /auth/logout-all | - | 204 | |
| POST | /auth/forgot-password | email | 202 دائماً | |
| POST | /auth/reset-password | token, password | 204 | 400 TOKEN_INVALID_OR_EXPIRED |
| GET | /auth/me | - | `{ user, stores: [{ id, name, subdomain, roles[], permissions[] }] }` | |
| PATCH | /auth/me | name?, locale? | `{ user }` | |
| POST | /auth/change-password | currentPassword, newPassword | 204 ويلغي باقي الجلسات | 401 INVALID_CREDENTIALS |

### OAuth (Google فقط)
- `GET /auth/google?returnTo=` تحويل إلى Google. `returnTo` مسار من قائمة مسموحة.
- `GET /auth/google/callback` يضبط cookie ويحوّل إلى الواجهة، ثم تستدعي `/auth/refresh`. الفشل: `?error=OAUTH_FAILED`.

## Stores
| Method | Path | Permission | Body / Success | Errors |
|---|---|---|---|---|
| GET | /stores | مسجل | متاجر المستخدم | |
| POST | /stores | مسجل | name, subdomain, defaultLocale, currency → 201 والمنشئ owner | 409 SUBDOMAIN_TAKEN |
| GET | /stores/check-subdomain?subdomain= | مسجل | `{ available }` | |
| GET | /stores/:storeId | settings:read | `{ store }` | 404 STORE_NOT_FOUND |
| PATCH | /stores/:storeId | settings:update | name?, defaultLocale?, currency? | |
| DELETE | /stores/:storeId | store:delete | 204 | 409 STORE_HAS_ORDERS |

## Store Staff
| Method | Path | Permission | Body / Success | Errors |
|---|---|---|---|---|
| GET | /stores/:storeId/staff | staff:read | أعضاء مع roles[] | |
| POST | /stores/:storeId/staff/invite | staff:invite | roleIds[], email? → 201 `{ id, inviteUrl, expiresAt }` | 409 ALREADY_MEMBER |
| GET | /stores/:storeId/invitations | staff:read | المعلقة | |
| DELETE | /stores/:storeId/invitations/:id | staff:invite | 204 | |
| POST | /invitations/accept | مسجل | token → `{ storeId, roles[] }` | 400 TOKEN_INVALID_OR_EXPIRED |
| PATCH | /stores/:storeId/staff/:userId | staff:update | roleIds[] | 409 LAST_OWNER |
| DELETE | /stores/:storeId/staff/:userId | staff:remove | 204 | 409 LAST_OWNER |
| GET | /permissions | مسجل | `string[]` | |
| GET | /stores/:storeId/roles | staff:read | `{ id, key, name, isSystem, permissions[] }` | |
| POST | /stores/:storeId/roles | roles:manage | name, permissions[] → 201 | |
| PATCH | /stores/:storeId/roles/:roleId | roles:manage | name?, permissions[] (المخصصة فقط) | |
| DELETE | /stores/:storeId/roles/:roleId | roles:manage | 204 | 409 ROLE_IN_USE |
| GET | /stores/:storeId/audit-logs | audit:read | سجل التدقيق | |

الدعوة لمرة واحدة، مدتها 7 أيام، وبالرابط أو بالبريد. إن حُدد email فلا يقبلها غيره.

**الأشكال:**
- `store` في `GET/PATCH /stores/:storeId`: `{ name, subdomain, defaultLocale, currency }`، وفي رد الإنشاء مع `id`.
- العضو: `{ userId, name, email, roles: string[] }` (مفاتيح الأدوار).
- الدعوة: `{ id, email | null, roles: string[], expiresAt }`.
- `inviteUrl`: `<الواجهة>/invitations/accept?token=...`.
- `change-password` يلغي باقي الجلسات ويجدد cookie هذا المتصفح.

## Customer Auth
حساب العميل **خاص بكل متجر**، والبريد فريد داخل المتجر فقط، ورمز متجر مرفوض في غيره. البادئة `/storefront/:subdomain/auth`، والمسارات `register, login, refresh, logout, forgot-password, reset-password` و`GET me`، بنفس أجسام Auth دون stores ودون اشتراط تأكيد البريد. خطأ: 404 STORE_NOT_FOUND، 409 EMAIL_TAKEN.

## Products

### تسعير المتغيرات (المرحلة 2)
- body الإنشاء والتعديل: `basePrice` (إلزامي لكل منتج، مستقل عن الخصائص)، و`options: [{ name, values: [{ value, price? }] }]`، و`variants: [{ values[], price?, stock }]`.
- السعر: سعر التوليفة، ثم أعلى سعر خاص بين قيمها، ثم `basePrice`. أي خاصية بلا سعر تأخذ `basePrice`.
- الطلب يرسل `variantId` و`quantity` فقط، والخادم يحسب السعر.

`Product = { id, slug, name, description, basePrice, images[], isActive, categoryIds[], options[], variants[], stock }`. `stock` عدد للمنتج بلا متغيرات، و`null` مع المتغيرات. كل متغير يعود مع `id` و`finalPrice` المحسوب. تعديل `options` يتطلب إرسال `variants` معها. حقلا `name` و`description` كائن بمفتاح اللغة ويلزم لغة المتجر الافتراضية، والمبالغ نص عشري.

| Method | Path | Permission | ملاحظة |
|---|---|---|---|
| GET | /stores/:storeId/products | products:read | `page, limit, sort, search, categoryId, isActive` |
| POST | /stores/:storeId/products | products:create | 201 Product، 409 SLUG_TAKEN أو SKU_TAKEN |
| GET | /stores/:storeId/products/:id | products:read | 404 NOT_FOUND |
| PATCH | /stores/:storeId/products/:id | products:update | حقول جزئية (يحافظ على `variants[].id` عند تطابق القيم) |
| DELETE | /stores/:storeId/products/:id | products:delete | 204 |

## صور المنتجات (Cloudflare R2) | `products:update`
المسار داخل التخزين: `<subdomain>/<اسم-المنتج>-<8 من المعرف>/<uuid>.<ext>`.

1. `POST /stores/:storeId/products/:id/images/upload-url` بـ `{ contentType, size }` ← 201 `{ key, uploadUrl, headers }`.
2. الواجهة ترفع الملف بـ `PUT uploadUrl` مع `headers` (خلال 10 دقائق).
3. `POST .../images` بـ `{ key }` ← `{ images[] }`.

الحذف: `DELETE .../images` بـ `{ url }`. الأنواع jpeg/png/webp، والحد 5MB و8 صور. الأخطاء: 409 IMAGE_LIMIT، 502 STORAGE_ERROR (عند فشل الوصول إلى R2 أو فشل الحذف)، 503 UPLOADS_UNAVAILABLE.

## Categories
`Category = { id, parentId|null, slug, name: { ar, en }, sortOrder }`. اسم لغة المتجر الافتراضية إلزامي. الصلاحيات `categories:read|create|update|delete`. القائمة مرتبة بـ `sortOrder`. حذف الأب ينقل أبناءه إلى الجذر. الأخطاء: 400 VALIDATION_ERROR (منها التداخل الدائري)، 404 NOT_FOUND، 409 SLUG_TAKEN.

### GET /stores/:storeId/categories
### POST /stores/:storeId/categories
### PATCH /stores/:storeId/categories/:id
### DELETE /stores/:storeId/categories/:id

## Orders
### GET /stores/:storeId/orders
`orders:read` | query: `page, limit, sort=-createdAt, status, from, to, search` (التاريخ `YYYY-MM-DD` بتوقيت القاهرة، والطرفان مشمولان).

`status`: `pending, confirmed, processing, shipped, delivered, returned, cancelled, refunded`

`data: Order[]`، و`Order = { id, number, status, isLocked, total, currency, itemsCount, createdAt, customer: { name, phone, history: { confirmed, unconfirmed, received, refused } } | null }`

`history` من طلبات العميل السابقة في نفس المتجر فقط (`app.customer_history`).

المبالغ نص عشري مثل `"150.00"`. **الطلب المحجوب:** `isLocked: true` و`customer: null`، والبحث لا يطابق بيانات عميله.

### GET /stores/:storeId/orders/:id
`orders:read` | `Order` مع `items: [{ productId, variantId, name: { ar, en }, quantity, unitPrice }]` و`shippingAddress: { country, governorate, city, street, notes? }` (نصوص للعرض)، والأخير `null` للمحجوب. خطأ: 404 NOT_FOUND.

### PATCH /stores/:storeId/orders/:id/status
`orders:update_status` | body: `{ status, cancelledBy?, cancelReason? }`، والأخيران إلزاميان عند `cancelled` (`cancelledBy`: `customer, merchant`؛ `cancelReason`: `unreachable, customer_request, out_of_stock, other`). والإلغاء يتطلب `orders:cancel`. خطأ: 409 INVALID_STATUS_TRANSITION، 409 ORDER_LOCKED.

### انتقالات الحالة
| من | إلى |
|---|---|
| pending | confirmed, cancelled |
| confirmed | processing, shipped, cancelled |
| processing | shipped, cancelled |
| shipped | delivered, returned |
| delivered | refunded |
| returned | refunded |
| cancelled, refunded | لا شيء |

## Themes
- `GET /themes` ← `[{ id }]`: `theme-1, theme-2, atelier, volt, bloom, nexus, lumina`.
- `GET /stores/:storeId/theme` (`themes:read`) ← `{ draft, published, publishedAt }` (كل منها قد يكون null).
- `PATCH` نفس المسار (`themes:customize`): `ThemeConfig` كاملاً بالإصدار 2، يحفظ المسودة. الحقل الخاطئ يُرفض 400 ولا يُصحح؛ الصور والروابط `https` أو فارغة.
- `POST .../theme/publish` ينشر المسودة؛ 409 NO_DRAFT.
- `POST .../theme/media/upload-url`: `{ kind: logo|banner, contentType, size ≤ 2MB }` ← `{ uploadUrl, headers, publicUrl }`.
- `GET /storefront/:subdomain` عام ← `{ name, currency, defaultLocale, logoUrl, countryId, theme }`.
- `GET /storefront/:subdomain/products?sort=top|latest`.
### GET /themes
### GET /stores/:storeId/theme
### PATCH /stores/:storeId/theme

## Wallet (محفظة واحدة لكل تاجر)
### GET /wallet
`{ balance, creditLimit, availableCredit, lockedOrders }` | الـ `balance` قد يكون سالباً.

رفع الإيصال: `POST /wallet/receipts/upload-url` بـ `{ contentType, size }` ← `{ key, uploadUrl, headers }`، ثم `PUT`. التخزين في bucket خاص (`R2_PRIVATE_BUCKET`)؛ دونه 503.
POST topup-requests: `{ method: vodafone_cash|instapay, amount, senderName, senderPhone, receiptKey }`.

## Analytics
`GET /stores/:storeId/analytics?period=today|week|month|year` (`stats:read`) ← `{ period, current[], previous[], statuses, products, governorates, paymentMethods, customers: { new, returning } }`، وعنصر السلسلة `{ start, orders, sales, delivered, returned }` بتوقيت القاهرة.
### POST /wallet/topup-requests
### GET /wallet/topup-requests
### GET /wallet/transactions

## Shipping (الموجة 1) | `shipping:manage`
| Method | Path | Body / Success |
|---|---|---|
| GET | /stores/:storeId/shipping | `{ countries: [{ countryId, price }], zones: [Zone] }` |
| PUT | /stores/:storeId/shipping/countries/:countryId | `{ price }` |
| DELETE | /stores/:storeId/shipping/countries/:countryId | 204 |
| POST | /stores/:storeId/shipping/zones | `Zone = { id, countryId, name, price, isActive, governorateIds[] }`، 409 GOVERNORATE_ALREADY_ZONED |
| PATCH/DELETE | /stores/:storeId/shipping/zones/:id | تعديل أو حذف |
| GET | /storefront/:subdomain/shipping?governorateId= | `{ price }`، أو `null` إن كان المتجر لا يشحن |

أولوية السعر: المجموعة، ثم الدولة. الخادم يضيفه إلى إجمالي الطلب.

## Plans (الموجة 1)
| Method | Path | Permission | Success |
|---|---|---|---|
| GET | /plans | مسجل | `[{ key, priceUsd, priceEgp }]` |
| GET | /subscription | wallet:read | `{ planKey, endsAt }` أو `null` |
| POST | /subscription | المالك | `{ planKey: "unlimited" }`، 409 INSUFFICIENT_BALANCE أو SUBSCRIPTION_UNAVAILABLE |

مفتاحا الخطط: `free` و`unlimited`. رابط الإحالة: `/signup?ref=CODE`.

40$ شهرياً من رصيد موجب بسعر صرف يحدده الأدمن، والتجديد يدوي.

## Referrals (الموجتان 1 و5)
| Method | Path | Success |
|---|---|---|
| GET | /referral | `{ code, url }` (المالك) |
| GET | /referral/commissions | `[{ amount, createdAt, paidAt }]` (`amount` بالجنيه EGP) |

`referralCode` يُرسل عند التسجيل فقط، والرمز غير المعروف يُتجاهل. 20% للمستوى المباشر فقط.

## Coupons | `coupons:manage`
`GET/POST /stores/:storeId/coupons` و`PATCH/DELETE .../coupons/:id`.

`Coupon = { id, code, type: percent|fixed, value, minSubtotal, maxUses|null, maxUsesPerPhone|null, startsAt|null, endsAt|null, isActive, usedCount }`. التواريخ `YYYY-MM-DD` بتوقيت القاهرة وشاملة. الرمز 3-30 من `A-Z 0-9 _ -`. خطأ: 409 COUPON_CODE_TAKEN.

## Stats
`GET /stores/:storeId/stats?from=&to=` (`stats:read`) ← `{ orders, sales, average, deliveryRate|null, statuses: [{ status, count }] }`. المبيعات تستثني الملغي والمرتجع والمسترد. التواريخ بتوقيت القاهرة.
`GET /stores/:storeId/stats/export` (`stats:export`) ← CSV بلا بيانات عملاء.

## Payment Gateways
`GET /payment-providers` يعيد لكل مزود: `{ id, countries[], fields: [{ key, secret, required }] }`. لمصر (`EG`): `paymob, kashier, fawry`. لا يُعرض `stripe` لمتجر مصري.
`gateways:read` للقراءة و`gateways:manage` للتعديل. POST: `{ provider, mode: "test"|"live", credentials: { ... } }`؛ PATCH جزئي (تغيير المفاتيح أو الوضع يلغي التحقق والتفعيل). الرد `{ id, provider, mode, isActive, verifiedAt, configured, webhookUrl }` ولا تُعاد المفاتيح السرية. `POST .../:id/verify` يختبر المفاتيح قبل التفعيل (501 `VERIFY_UNAVAILABLE` في التطوير حتى ربط المزودين). خطأ: 409 GATEWAY_EXISTS، 409 NOT_VERIFIED.
### GET /stores/:storeId/payment-gateways
### POST /stores/:storeId/payment-gateways
### PATCH /stores/:storeId/payment-gateways/:id
### POST /stores/:storeId/payment-gateways/:id/verify
### DELETE /stores/:storeId/payment-gateways/:id

## Admin (لوحة الأدمن)
هوية مستقلة عن التجار: البادئة `/admin`، ورمز الدخول `kind: admin`، وكوكي تجديد خاص `matgr_admin_rt` مساره `/v1/admin/auth`. رمز التاجر يُرفض بـ 403 في مسارات الأدمن والعكس. أدوار المنصة: `super_admin, admin, support, billing_admin, board` وصلاحياتها `admin:*`. كل تعديل إداري يُسجل في سجل التدقيق، ومعظمها يتطلب `reason` (2-500 حرف). عنوان IP في السجل من اتصال الطلب مباشرة، ولا تُقرأ ترويسة `x-forwarded-for` بلا وسيط موثوق.

### Admin Auth
| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | /admin/auth/login | email, password | 200 `{ accessToken, expiresIn, user: { id, name, email, locale, role, kind: "admin" }, role, permissions[] }` + cookie | 401 INVALID_CREDENTIALS، 429 RATE_LIMITED (10/دقيقة لكل IP) |
| POST | /admin/auth/refresh | - (cookie) | 200 نفس رد الدخول | 403 CSRF_INVALID، 401 REFRESH_REUSED (60/دقيقة بمفتاح الجلسة) |
| POST | /admin/auth/logout | - | 204 | 403 CSRF_INVALID |
| POST | /admin/auth/logout-all | - | 204 | |
| GET | /admin/auth/me | - | `{ user, role, permissions[] }` | |

**مدة جلسة الأدمن 30 يوماً (قرار صاحب المشروع | 2026-12-30):** رمز الدخول `expiresIn: 2592000` (30 يوماً)، وكوكي التجديد 30 يوماً مع تدوير عند كل تجديد. الخروج من كل الأجهزة (`logout-all`) وتعطيل الموظف يبطلان رموز الدخول الصادرة فوراً مهما طالت مدتها، وإعادة التفعيل لا تحيي رمزاً قديماً. رموز التاجر والعميل تبقى 15 دقيقة مع تجديد تلقائي.

### التجار | `admin:merchants` (القراءة تكفيها `admin:merchants:read`)
- `GET /admin/merchants`: `page, limit, sort, search, isActive`. الفرز: `-createdAt` (افتراضي)، `name, -name, stores, -stores, creditLimit, -creditLimit, createdAt`.
- `Merchant = { id, userId, name, email, stores, balance, creditLimit, availableCredit, limitOverride, isActive, planKey, subscriptionEndsAt, createdAt }`.
- `GET /admin/merchants/:id` ← `Merchant` مع `storesList[]`. خطأ: 404 NOT_FOUND.
- `PATCH /admin/merchants/:id`: `{ businessName?, isActive?, reason? }` ← `Merchant`. تعطيل التاجر يمنع رموزه الصالحة وتسجيل دخوله بـ 403 `ACCOUNT_SUSPENDED`.
- `PATCH /admin/merchants/:id/credit-limit` (`admin:wallet`): `{ creditLimit, reason }` (قيمة غير سالبة، و`null` يعيد التاجر لفئة الرصيد) ← `{ merchantId, balance, creditLimit, availableCredit, limitOverride, unlockedOrders }`. يُسجل في audit ويُشعر التاجر.

### المتاجر | `admin:stores` (القراءة تكفيها `admin:stores:read`)
- `GET /admin/stores`: `status, merchantId, search` + ترقيم. `Store = { id, name, subdomain, merchantId, ownerUserId, merchant, status, currency, defaultLocale, createdAt }`.
- `GET /admin/stores/:id` ← `Store`. خطأ: 404 NOT_FOUND.
- `PATCH /admin/stores/:id/status`: `{ status: active|suspended, reason }` ← `Store`. المتجر الموقوف تُرفض واجهة عملائه كلها بـ 403 `STORE_SUSPENDED`.

### طلبات شحن المحفظة | `admin:wallet`
- `GET /admin/wallet/topup-requests`: `status, merchantId, search` + ترقيم، الأحدث أولاً ← `{ id, merchantId, merchant, method, amount, senderName, senderPhone, receiptImageUrl, status, rejectionReason, reviewedBy, reviewedAt, createdAt }`.
- `PATCH /admin/wallet/topup-requests/:id`: `{ approve, reason? }` والرفض يتطلب سبباً ← الطلب مع `balance, unlockedOrders`. القبول يضيف الرصيد ويفك حجب الطلبات الأقدم أولاً. خطأ: 409 TOPUP_ALREADY_REVIEWED، 404 NOT_FOUND.

### التسعير | `admin:pricing`
- `GET /admin/pricing` ← `{ freeOrdersPerMonth, extraOrderPrice, defaultCreditLimit, unlimitedPriceUsd, usdEgpRate, referralPercent, themeAuthorPercent, unlimitedPriceEgp, updatedAt }`.
- `PATCH /admin/pricing`: تعديل جزئي لنفس الحقول (عدا `unlimitedPriceEgp` المحسوب) مع `reason` إلزامي ← نفس الرد مع `unlockedOrders`. المبالغ نص عشري.

### فئات حد الدين | القراءة `admin:pricing` أو `admin:wallet`، التعديل `admin:pricing`
- `GET /admin/credit-tiers` ← `[{ id, minTopup, creditLimit|null, updatedAt }]` مرتبة تصاعدياً.
- `PUT /admin/credit-tiers/:minTopup`: `{ creditLimit|null, reason }` ← الفئة مع `unlockedOrders`.

### سجل التدقيق | `admin:audit`
- `GET /admin/audit-logs`: `action, actorId, actorType, storeId, target, from, to, search` + ترقيم، الأحدث أولاً ← `{ id, storeId|null, createdAt, actorType, actorId, actorName, action, target, metadata, ip? }`. التواريخ `YYYY-MM-DD` بتوقيت القاهرة.

### طلبات المنصة | `admin:orders:read`
- `GET /admin/orders`: `storeId, status, isLocked, from, to, search` + ترقيم ← `{ id, storeId, storeName, storeSubdomain, number, status, isLocked, total, currency, itemsCount, createdAt, customer }`. الطلب المحجوب `customer: null` والبحث لا يطابق بيانات عميله.

### إحصائيات المنصة | أي صلاحية أدمن
- `GET /admin/stats?period=today|week|month|year` ← `{ period, merchantsCount, storesCount, activeStoresCount, suspendedStoresCount, ordersCount, lockedOrdersCount, sales, deliveryRate|null, pendingTopupsCount, pendingTopupsAmount, activeSubscriptionsCount, current[], previous[], statuses: [{ status, count }], topStores: [{ storeId, name, subdomain, orders, sales }] }`. عنصر السلسلة `{ start, orders, sales, delivered, returned }` بتوقيت القاهرة، والمبيعات تستثني الملغي والمرتجع والمسترد.

### الإشعارات
- `GET /admin/notifications` (`admin:stores` أو `admin:merchants` أو `admin:wallet` أو صلاحية قراءة): `storeId, type` + ترقيم ← `{ id, storeId, storeName, userId, type, payload, readAt, createdAt }`.
- `POST /admin/notifications` (`admin:stores` أو `admin:merchants`): `{ storeId, type, title, message, userId? }` ← 201 الإشعار مع `storeName`. خطأ: 404 STORE_NOT_FOUND.

### سوق القوالب | `admin:themes`
- `GET /admin/themes`: `status, search` + ترقيم ← `{ id, slug, version, ownerMerchantId, ownerName, status, priceEgp, isActive, definition, rejectionReason, purchasesCount, createdAt }`.
- `PATCH /admin/themes/:id/review`: `{ approve, priceEgp, reason? }` والرفض يتطلب سبباً ← نفس العنصر. يُشعر صاحب القالب.
- `PATCH /admin/themes/:id`: `{ priceEgp?, isActive?, reason? }` ← نفس العنصر.

### الباقات والاشتراكات | `admin:pricing`
- `GET /admin/plans` ← `[{ key, priceUsd, priceEgp, isActive }]` للباقتين `free` و`unlimited`.
- `PATCH /admin/plans/unlimited`: `{ priceUsd?, isActive?, reason }` ← الباقة. تعطيلها يمنع اشتراكاً جديداً.
- `GET /admin/subscriptions` (`admin:wallet` أو `admin:pricing`): `merchantId, active` + ترقيم ← `{ id, merchantId, merchantName, planKey, priceUsd, exchangeRate, amountEgp, startsAt, endsAt, createdAt }`.

### التكاملات | `admin:stores` (القراءة تكفيها `admin:stores:read`)
- `GET /admin/carriers` ← `[{ key, name, isActive }]`. `PATCH /admin/carriers/:key`: `{ name?, isActive?, reason? }`.
- `GET /admin/platforms` ← `[{ key, name, kind: affiliate|dropshipping, isActive }]`. `PATCH /admin/platforms/:key`: `{ name?, kind?, isActive?, reason? }`. التعطيل يخفي الشركة أو المنصة عن التجار.

### موظفو المنصة | `admin:staff` (super_admin فقط)
- `Staff = { id, name, email, locale, role, isActive, createdAt }`.
- `GET /admin/staff`: `search, role, isActive` + ترقيم، الأحدث أولاً.
- `GET /admin/staff/roles` ← `[{ key, permissions[] }]` لأدوار المنصة.
- `POST /admin/staff`: `{ name, email, password (8 على الأقل), role }` ← 201 `Staff`. خطأ: 409 EMAIL_TAKEN، 400 VALIDATION_ERROR (منه الدور غير الصالح).
- `PATCH /admin/staff/:id`: `{ name?, role?, isActive?, reason }` ← `Staff`. التعطيل يبطل جلساته فوراً. خطأ: 404 NOT_FOUND، 409 SELF_UPDATE (لا يعدل الأدمن دوره أو تفعيله بنفسه)، 409 LAST_SUPER_ADMIN.

## Storefront (Public)
المتجر الموقوف تُرفض كل مسارات واجهة عملائه (بما فيها التتبع ودخول العميل) بـ 403 `STORE_SUSPENDED`.

### GET /storefront/:subdomain/products
### GET /storefront/:subdomain/products/:slug
### POST /storefront/:subdomain/orders
الشراء بدون حساب مسموح؛ وبرمز عميل يُربط الطلب بحسابه. حد: 10 في الدقيقة لكل IP.

body: `{ idempotencyKey, customer: { name, phone }, shippingAddress: { governorateId, cityId, street, notes? }, items: [{ productId, variantId?, quantity }], couponCode? }`

201: `{ number, total, shippingFee, discount, currency }`. نفس `idempotencyKey` بنفس الجسم يعيد نفس الرد. `variantId` إلزامي للمنتج ذي المتغيرات.

الأخطاء: 400 VALIDATION_ERROR، 409 OUT_OF_STOCK (`details: [{ field: "items.0", code }]`)، 409 COUPON_INVALID، 409 IDEMPOTENCY_CONFLICT، 422 SHIPPING_UNAVAILABLE، 422 ORDER_REJECTED (المحظور؛ غير منفذ في خادم التطوير).

### GET /storefront/:subdomain/products و /products/:slug
عامة، المنتجات النشطة فقط، وتفك ترميز الـ `slug` العربي بأمان (الترميز التالف يرجع `404 NOT_FOUND`). القائمة بـ `page, limit` و`meta`. العنصر: `Product` مع `currency`، ولكل متغير `id, values, stock, finalPrice`. خطأ: 404 NOT_FOUND.

### POST /storefront/:subdomain/orders/track (بدون جلسة)
body: `{ number, phone }` (الهاتف المسجل في الطلب). حد: 10 محاولات في الدقيقة لكل IP. خطأ واحد `404 ORDER_NOT_FOUND` سواء كان الخطأ في الرقم أو الهاتف.

`{ number, status, total, currency, createdAt, updatedAt, steps: [{ status, at, state }] }`
- `steps`: `pending, confirmed, processing, shipped, delivered`، و`state`: `done | current | upcoming`، و`at` قد يكون `null`.
- عند `cancelled, returned, refunded` لا توجد خطوة `current`؛ تعرض الواجهة الحالة منفصلة.
- لا تُعاد بيانات العميل أو عنوانه.

### GET /storefront/:subdomain/orders (بجلسة عميل)
طلبات العميل المسجل دون إدخال رقم أو هاتف: مصفوفة بنفس شكل التتبع مع `id`، الأحدث أولاً. لا تُربط طلبات الضيف بحساب جديد بمجرد تطابق الهاتف.

### GET /storefront/:subdomain/orders/:id (بجلسة عميل)
نفس عنصر القائمة. `items` تُضاف مع checkout.

## Geo
عامة بدون جلسة. الرد: `[{ id, name: { ar, en } }]`.

### GET /geo/countries
### GET /geo/countries/:id/governorates
### GET /geo/governorates/:id/cities

## i18n
### GET /i18n/:locale
### GET /stores/:storeId/i18n/:locale

## Rate Limits
- Auth: 10 req/min لكل IP (وتجديد الجلسة 60/دقيقة بمفتاح الجلسة)
- Admin auth login: 10 req/min لكل IP، وadmin refresh: 60/دقيقة بمفتاح الجلسة
- API: 100 req/min per user
- Storefront: 300 req/min per store

## Webhooks
### POST /webhooks/payment/:provider
### POST /webhooks/shipping/:provider

(كل Endpoint يُفصّل لاحقاً: method, path, params, body, response, errors, permissions)
