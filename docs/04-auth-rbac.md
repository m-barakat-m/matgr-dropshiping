# Auth & RBAC

> **المسؤول:** Mohamed Barakat (Backend) + Karem Osman (Database)
> **الحالة:** مسودة للمراجعة.

## نظرة عامة
- **Auth:** JWT + Refresh Tokens. جدول هوية واحد `users`، ونوع الهوية في الرمز.
- **RBAC:** Role-Based Access Control مع Permissions دقيقة
- **Tenancy:** كل Request متعلق بمتجر يُضبط له `store_id`
- **Audit:** كل عملية حساسة تُسجّل في `audit_logs`

## الأدوار (Roles)

### Merchant (Store Staff)
المصدر المعتمد: `backend/src/rbac/permissions.ts`.
- للعضو دور أو أكثر، وصلاحياته اتحادها. أي وظيفة أخرى تُنشأ كدور مخصص للمتجر.
- لا يمنح أحد صلاحية لا يملكها، ولا يعدل عضواً يملك صلاحيات ليست عنده.
- المالك يُعرف من `merchants.user_id` دون صف في `store_staff`. دعوة `owner` للمالك فقط، ولا يُحذف آخر مالك.
- الأدوار المتعددة والمخصصة تنتظر تعديل الجداول (انظر `KAREM.md`).

| المفتاح | الدور | الصلاحيات |
|---|---|---|
| `owner` | المالك | `*` |
| `general_manager` | مدير عام | الكل عدا `store:delete` |
| `general_supervisor` | مشرف عام | `settings:read`, `products:read`, `categories:read`, `products:create`, `products:update`, `categories:create`, `categories:update`, `orders:read`, `orders:update`, `orders:update_status`, `customers:read`, `invoices:print`, `inventory:read`, `inventory:adjust`, `orders:create`, `orders:cancel`, `staff:read`, `stats:read` |
| `supervision_manager` | مدير إشراف | `settings:read`, `orders:read`, `orders:update`, `orders:update_status`, `customers:read`, `invoices:print`, `staff:read`, `staff:invite`, `staff:update`, `staff:remove`, `orders:cancel`, `stats:read` |
| `supervisor` | مشرف | `settings:read`, `orders:read`, `orders:update`, `orders:update_status`, `customers:read`, `invoices:print`, `orders:cancel`, `staff:read` |
| `accounts_manager` | مدير حسابات | `settings:read`, `orders:read`, `wallet:read`, `stats:read`, `invoices:print`, `orders:refund`, `wallet:topup_request`, `gateways:read`, `gateways:manage`, `stats:export` |
| `accountant` | محاسب | `settings:read`, `orders:read`, `wallet:read`, `stats:read`, `invoices:print` |
| `warehouse_manager` | مدير مخازن | `settings:read`, `products:read`, `categories:read`, `inventory:read`, `inventory:adjust`, `orders:read`, `invoices:print`, `orders:update_status`, `stats:read` |
| `warehouse_staff` | موظف مخازن | `settings:read`, `products:read`, `categories:read`, `inventory:read`, `inventory:adjust`, `orders:read`, `invoices:print` |
| `products_manager` | مدير المنتجات | `settings:read`, `products:read`, `categories:read`, `products:create`, `products:update`, `categories:create`, `categories:update`, `products:delete`, `categories:delete`, `inventory:read`, `stats:read` |
| `products_officer` | مسؤول المنتجات | `settings:read`, `products:read`, `categories:read`, `products:create`, `products:update`, `categories:create`, `categories:update` |
| `data_analyst` | محلل بيانات | `settings:read`, `products:read`, `categories:read`, `orders:read`, `inventory:read`, `stats:read`, `stats:export` |
| `moderator` | مودريتور | `settings:read`, `products:read`, `categories:read`, `orders:read`, `orders:create`, `orders:update`, `orders:update_status`, `customers:read` |
| `media_buyer` | ميديا باير | `settings:read`, `products:read`, `categories:read`, `stats:read`, `marketing:manage` |
| `viewer` | مشاهد | `settings:read`, `products:read`, `categories:read`, `orders:read`, `stats:read` |

### Platform Admin
| Role | Scope | Permissions |
|------|-------|-------------|
| `super_admin` | كل شيء | `*` (all) |
| `admin` | إدارة المنصة | `admin:merchants`, `admin:stores`, `admin:wallet`, `admin:themes`, `admin:pricing`, `admin:audit` |
| `support` | دعم فني | `admin:merchants:read`, `admin:stores:read`, `admin:orders:read` |
| `billing_admin` | مالية | `admin:wallet`, `admin:pricing`, `admin:audit` |

### Customer
| Role | Scope | Permissions |
|------|-------|-------------|
| `customer` | حسابه فقط | `profile:read`, `profile:update`, `orders:read_own`, `orders:create`, `addresses:*` |

## حسابات العملاء
خاصة بكل متجر. رمز الوصول للعميل يحمل `storeId` ويُرفض في أي متجر آخر، وcookie التجديد بالمسار `/v1/storefront/:subdomain/auth`.

## Middleware Chain
1. **Tenancy:** يحدد المتجر من `:storeId` أو `:subdomain`. إن وُجد `X-Store-Subdomain` وخالفه: `400 TENANT_MISMATCH`. المتجر الموقوف يُرفض.
2. **Auth:** يتحقق من JWT ونوع الهوية (`merchant` / `customer` / `admin`).
3. **Membership:** المالك أو العضو فقط، وغيرهما يحصل على `404 STORE_NOT_FOUND`.
4. **RBAC:** `403 FORBIDDEN` عند نقص الصلاحية.
5. **RLS:** داخل transaction تُضبط `app.user_id` و`app.merchant_id` و`app.store_id` بعد التحقق من العضوية.
6. **Audit:** تسجيل العمليات الحساسة.

## الرموز والأمان
- Access Token مدته 15 دقيقة ويُحفظ في ذاكرة الواجهة.
- Refresh Token مدته 30 يوماً في cookie بخصائص `HttpOnly; Secure; SameSite=Lax`، مع `Path` خاص بكل نوع هوية، ويُدوَّر مع كل استخدام. إعادة استخدام رمز قديم تلغي الجلسة.
- `refresh` و`logout` يتطلبان `Origin` مسموحاً وترويسة `X-CSRF: 1`.
- CORS: قائمة دقيقة (`https://platform.com` و`https://<label>.platform.com`) مع credentials، دون `*`.
- كلمات المرور Argon2id، من 8 إلى 128 حرفاً.
