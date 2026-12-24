# Architecture

## نظرة عامة
- Multi-Tenant SaaS
- Tenancy: Subdomain-based (store1.platform.com)
- Isolation: Shared Schema + tenant_id + RLS
- Backend: Node.js + TypeScript (strict)
- Frontend: React + TypeScript
- Database: PostgreSQL 15+
- Cache/Queue: Redis + BullMQ

## هيكل المستودع
Monorepo: `backend/` و`frontend/` (Next.js) و`db/` و`scripts/` و`locales/` و`docs/`.

## المكونات
### Backend
- API Layer (Controllers/Routes)
- Service Layer (Business Logic)
- Repository Layer (Data Access via ORM)
- Middleware (Auth, Tenancy, RBAC, Rate Limit)
- Event Bus (Internal events)
- Queue Workers (Cron, Email, Webhooks)

### Frontend
- Merchant Dashboard (React SPA/Next.js)
- Customer Storefront (React SPA/Next.js)
- Admin Panel (React SPA/Next.js)
- Shared Design System + Widgets
- i18n + Theme Provider

### Database
- PostgreSQL 15+ (Shared Schema + RLS)
- Redis (Cache, Sessions, Queue)

## تدفقات البيانات
### Request Flow
1. Request → Wildcard DNS → Load Balancer
2. Tenancy Middleware: extract subdomain → resolve store_id
3. Auth Middleware: verify JWT → user_id
4. RBAC Middleware: verify permission
5. Controller → Service → Repository → DB
6. Response

### Order Flow
1. Customer creates order (storefront)
2. Backend: validate → check monthly limit → create order
3. Trigger: increment monthly_order_counters
4. If limit exceeded → deduct from wallet
5. Event: order.created → notifications
6. Merchant updates status → Event: order.status_changed

### Wallet Topup Flow
1. Merchant submits topup request (Vodafone Cash/InstaPay)
2. Admin reviews → approve/reject
3. If approved: wallet_transactions (credit) + balance update
4. Audit log

## البيئات
- Development: local
- Staging: staging.platform.com
- Production: platform.com + *.platform.com

## المكدس التقني
(يُحدّد بالاتفاق مع الفريق — انظر 16-coding-standards.md)