# Database Schema

> **المسؤول:** Karem Osman
> **القاعدة:** أي تغيير في Schema يُوثّق هنا أولاً + Migration جديدة.

## استراتيجية العزل
- Shared Schema + `tenant_id` / `store_id` في كل جدول
- PostgreSQL RLS policies
- Indexes على `tenant_id` / `store_id` في كل جدول

## الجداول

### Auth & RBAC
```sql
users (id, email UNIQUE, password_hash, role_type, is_active, created_at, updated_at)
merchants (id, user_id FK, created_at, updated_at)
store_staff (id, store_id FK, user_id FK, role, permissions JSONB, invited_by, invited_at, accepted_at, created_at, updated_at)
platform_admins (id, user_id FK, role, created_at, updated_at)
sessions (id, user_id FK, token_hash, expires_at, created_at)
refresh_tokens (id, user_id FK, token_hash, expires_at, created_at)
roles (id, name, scope, created_at)
permissions (id, key, description, created_at)
role_permissions (role_id, permission_id)
invitations (id, store_id FK, email, role, token, expires_at, status, created_at)
audit_logs (id, actor_id, actor_type, action, target_type, target_id, metadata JSONB, ip, created_at)