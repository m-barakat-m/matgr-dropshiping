# Auth & RBAC

> **المسؤول:** Mohamed Barakat (Backend) + Karem Osman (Database)
> **الحالة:** مسودة أولية — تُراجع قبل بدء Auth module.

## نظرة عامة
- **Auth:** JWT + Refresh Tokens
- **RBAC:** Role-Based Access Control مع Permissions دقيقة
- **Tenancy:** كل Request مرتبط بـ `store_id` (من subdomain)
- **Audit:** كل عملية حساسة تُسجّل في `audit_logs`

## الأدوار (Roles)

### Merchant (Store Staff)
| Role | Scope | Permissions |
|------|-------|-------------|
| `owner` | كل شيء في المتجر | `*` (all) |
| `manager` | إدارة يومية | `products:*`, `orders:*`, `staff:read`, `staff:invite`, `themes:*`, `wallet:read`, `wallet:topup_request`, `settings:read`, `settings:update`, `stats:read` |
| `staff` | عمليات محدودة | `products:read`, `products:update`, `orders:read`, `orders:update_status`, `stats:read` |
| `viewer` | قراءة فقط | `products:read`, `orders:read`, `stats:read` |

### Platform Admin
| Role | Scope | Permissions |
|------|-------|-------------|
| `super_admin` | كل شيء | `*` (all) |
| `admin` | إدارة المنصة | `merchants:*`, `stores:*`, `wallet:review`, `themes:*`, `pricing:*`, `audit:read` |
| `support` | دعم فني | `merchants:read`, `stores:read`, `orders:read` (support only) |
| `billing_admin` | مالية | `wallet:*`, `pricing:*`, `audit:read` |

### Customer
| Role | Scope | Permissions |
|------|-------|-------------|
| `customer` | حسابه فقط | `profile:read`, `profile:update`, `orders:read_own`, `orders:create`, `addresses:*` |

## Permission Keys (كاملة)

### Products
- `products:read`, `products:create`, `products:update`, `products:delete`

### Orders
- `orders:read`, `orders:update_status`, `orders:cancel`, `orders:refund`

### Staff
- `staff:read`, `staff:invite`, `staff:update`, `staff:remove`

### Themes
- `themes:read`, `themes:customize`

### Wallet
- `wallet:read`, `wallet:topup_request`

### Settings
- `settings:read`, `settings:update`

### Stats
- `stats:read`

### Admin
- `admin:merchants`, `admin:stores`, `admin:wallet`, `admin:pricing`, `admin:audit`

### Customer (Self)
- `profile:read`, `profile:update`, `orders:read_own`, `orders:create`, `addresses:*`

## Middleware Chain

### 1. TenancyMiddleware
