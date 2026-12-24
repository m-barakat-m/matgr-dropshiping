# API Contracts

> **المسؤول:** Mohamed Barakat
> **القاعدة:** أي Endpoint جديد أو تغيير يُوثّق هنا أولاً قبل الكود.

## Convention
- Base URL: `https://api.platform.com/v1`
- Auth: `Authorization: Bearer <jwt>`
- Tenancy: من المسار (`:storeId` أو `:subdomain`)، و`X-Store-Subdomain` اختياري ويجب أن يطابقه.
- Response: `{ success: true, data, meta? }`
- Errors: `{ success: false, error: { code, details?: [{ field, code }] } }` — أكواد ثابتة تترجمها الواجهة.
- Pagination: `?page=1&limit=20&sort=-createdAt&search=` و`meta: { page, limit, total, totalPages }`. الحد الأقصى `limit=100`. الفلاتر بأسماء الحقول.
- كل endpoint قد يرجع `400 VALIDATION_ERROR` و`429 RATE_LIMITED`، والمحمي `401 UNAUTHENTICATED` أو `401 TOKEN_EXPIRED` (تستدعي الواجهة refresh) و`403 FORBIDDEN`.

`Session = { accessToken, expiresIn, user: { id, name, email, locale } }`

## Auth
| Method | Path | Body | Success | Errors |
|---|---|---|---|---|
| POST | /auth/register | name, email, password, locale | 201 `{ user }` | 409 EMAIL_TAKEN |
| POST | /auth/verify-email | token | 204 | 400 TOKEN_INVALID_OR_EXPIRED |
| POST | /auth/login | email, password | 200 Session + cookie | 401 INVALID_CREDENTIALS, 403 EMAIL_NOT_VERIFIED |
| POST | /auth/refresh | — | 200 Session | 401 REFRESH_REUSED, 403 CSRF_INVALID |
| POST | /auth/logout | — | 204 | 403 CSRF_INVALID |
| POST | /auth/logout-all | — | 204 | |
| POST | /auth/forgot-password | email | 202 دائماً | |
| POST | /auth/reset-password | token, password | 204 | 400 TOKEN_INVALID_OR_EXPIRED |
| GET | /auth/me | — | `{ user, stores: [{ id, name, subdomain, roles[], permissions[] }] }` | |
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

## Customer Auth
حساب العميل **خاص بكل متجر**، والبريد فريد داخل المتجر فقط، ورمز متجر مرفوض في غيره. البادئة `/storefront/:subdomain/auth`، والمسارات `register, login, refresh, logout, forgot-password, reset-password` و`GET me`، بنفس أجسام Auth دون stores ودون اشتراط تأكيد البريد. خطأ: 404 STORE_NOT_FOUND، 409 EMAIL_TAKEN.

## Products

### تسعير المتغيرات (المرحلة 2)
- body الإنشاء والتعديل: `basePrice` (إلزامي لكل منتج، مستقل عن الخصائص)، و`options: [{ name, values: [{ value, price? }] }]`، و`variants: [{ values[], price?, stock }]`.
- السعر: سعر التوليفة، ثم أعلى سعر خاص بين قيمها (ينتظر تأكيد صاحب المشروع)، ثم `basePrice`. أي خاصية بلا سعر تأخذ `basePrice`.
- الطلب يرسل `variantId` و`quantity` فقط، والخادم يحسب السعر.

### GET /stores/:storeId/products
### POST /stores/:storeId/products
### GET /stores/:storeId/products/:id
### PATCH /stores/:storeId/products/:id
### DELETE /stores/:storeId/products/:id

## Categories
### GET /stores/:storeId/categories
### POST /stores/:storeId/categories
### PATCH /stores/:storeId/categories/:id
### DELETE /stores/:storeId/categories/:id

## Orders
### GET /stores/:storeId/orders
`orders:read` — query: `page, limit, sort=-createdAt, status, from, to, search` (التاريخ `YYYY-MM-DD` بتوقيت القاهرة، والطرفان مشمولان).

`status`: `pending, confirmed, processing, shipped, delivered, returned, cancelled, refunded`

`data: Order[]`، و`Order = { id, number, status, isLocked, total, currency, itemsCount, createdAt, customer: { name, phone } | null }`

المبالغ نص عشري مثل `"150.00"`. **الطلب المحجوب:** `isLocked: true` و`customer: null`، والبحث لا يطابق بيانات عميله.

### GET /stores/:storeId/orders/:id
`orders:read` — `Order` مع `items: [{ productId, variantId, name, quantity, unitPrice }]` و`shippingAddress`، والأخير `null` للمحجوب. خطأ: 404 NOT_FOUND.

### PATCH /stores/:storeId/orders/:id/status
`orders:update_status` — body: `{ status, cancelledBy?, cancelReason? }`، والأخيران إلزاميان عند `cancelled` (من الأسباب `unreachable`، والقيم كما في `docs/03-db-schema.md`). والإلغاء يتطلب `orders:cancel`. خطأ: 409 INVALID_STATUS_TRANSITION، 409 ORDER_LOCKED.

## Themes
### GET /themes
### GET /stores/:storeId/theme
### PATCH /stores/:storeId/theme

## Wallet (محفظة واحدة لكل تاجر)
### GET /wallet
`{ balance, creditLimit, availableCredit, lockedOrders }` — الـ `balance` قد يكون سالباً.
### POST /wallet/topup-requests
### GET /wallet/topup-requests
### GET /wallet/transactions

## Payment Gateways
### GET /stores/:storeId/payment-gateways
### POST /stores/:storeId/payment-gateways
### PATCH /stores/:storeId/payment-gateways/:id
### DELETE /stores/:storeId/payment-gateways/:id

## Admin
### GET /admin/merchants
### PATCH /admin/merchants/:id
### PATCH /admin/merchants/:id/credit-limit
`admin:wallet` — body: `{ creditLimit, reason }` (قيمة غير سالبة). يُسجل في audit.
### GET /admin/stores
### GET /admin/wallet/topup-requests
### PATCH /admin/wallet/topup-requests/:id
### GET /admin/audit-logs
### GET /admin/pricing
### PATCH /admin/pricing

## Storefront (Public)
### GET /storefront/:subdomain/products
### GET /storefront/:subdomain/products/:slug
### POST /storefront/:subdomain/orders
### GET /storefront/:subdomain/orders/:id (auth customer)

## Geo
### GET /geo/countries
### GET /geo/countries/:id/governorates
### GET /geo/governorates/:id/cities

## i18n
### GET /i18n/:locale
### GET /stores/:storeId/i18n/:locale

## Rate Limits
- Auth: 10 req/min لكل IP
- API: 100 req/min per user
- Storefront: 300 req/min per store

## Webhooks
### POST /webhooks/payment/:provider
### POST /webhooks/shipping/:provider

(كل Endpoint يُفصّل لاحقاً: method, path, params, body, response, errors, permissions)
