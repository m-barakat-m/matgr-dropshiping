# Database Schema

> **المسؤول:** Karem Osman
> **القاعدة:** أي تغيير في Schema يُوثّق هنا أولاً + Migration جديدة.

PostgreSQL 15+ (يُختبر على 16). الـ migrations في `db/migrations` بأداة dbmate (up/down).

## استراتيجية العزل
- Shared Schema + `store_id` + RLS: ‏migrations واحدة وتطوير أسرع، مع عزل تفرضه قاعدة البيانات.
- كل جدول تابع لمتجر فيه `store_id` مفهرس. الهوية وRBAC عامة، والمحفظة تُعزل بـ `merchant_id`.
- السياق يُضبط لكل transaction: `app.user_id`, `app.merchant_id`, `app.store_id`. غيابه يعني لا صفوف.
- التطبيق يتصل بعضو في `app_user` لا يملك الجداول. لا نستخدم `FORCE ROW LEVEL SECURITY` لأنه يعطل دوال SECURITY DEFINER إن لم يكن المالك superuser.
- `app_admin` له سياسات وصول كامل.
- قاعدة البيانات تثق بالسياق الذي يضبطه الـ backend، والصلاحيات تُفحص في التطبيق.

## قرارات عامة
- المعرّفات `uuid`، والتواريخ `timestamptz`، والمبالغ `numeric(14,3)`.
- الحالات `text` مع `CHECK` (تُضاف قيمة جديدة بـ migration صغيرة).
- المحتوى المترجم `jsonb` بمفتاح اللغة، مثل `{"ar":"...","en":"..."}`. لا أعمدة `name_ar` / `name_en`. لغة المتجر الافتراضية إلزامية.
- العلاقات بين جداول المتجر بمفاتيح مركبة `(store_id, id)` حتى لا يشير صف إلى متجر آخر.
- الجلسات في `refresh_tokens` فقط (لا جدول `sessions`).
- الصلاحيات من `roles` / `role_permissions` فقط، و`store_staff.role_id` يشير إليها.
- حساب العميل عام في `users`، و`store_customers` يربطه بالمتجر.

## المرحلة 1: Auth & Tenancy (لها migrations)
| الجدول | الأعمدة الرئيسية | RLS |
|---|---|---|
| users | email فريد، full_name، password_hash (يقبل NULL مع OAuth)، is_active | لا |
| user_identities | user_id، provider، provider_user_id (فريدان معاً) | لا |
| merchants | user_id فريد، business_name | لا |
| roles, permissions, role_permissions | key، scope = platform/store | لا |
| platform_admins | user_id فريد، role_id | لا |
| refresh_tokens, password_reset_tokens | user_id، token_hash، expires_at | لا |
| stores | merchant_id، name، subdomain فريد، status، logo_url، default_locale، currency، settings | نعم |
| store_staff | store_id، user_id، role_id، accepted_at | نعم |
| invitations | store_id، email، role_id، token_hash، status، expires_at | نعم |
| audit_logs | store_id، actor، action، target، metadata، ip (إلحاقي) | نعم |

دوال ما قبل تحديد المستأجر: `app.resolve_store(subdomain)` و`app.find_invitation(token_hash)`.

## المراحل التالية (تصميم، بلا migrations بعد)

### المرحلة 2: المتاجر والمنتجات
- **categories**: store_id، parent_id، slug (فريد في المتجر)، name jsonb، sort_order.
- **products**: store_id، slug (فريد في المتجر)، name jsonb، description jsonb، images jsonb، is_active.
- **product_variants**: store_id، product_id، name jsonb، sku، price، stock (≥ 0)، attributes jsonb، is_default. السعر والمخزون هنا فقط، ولكل منتج variant افتراضي واحد.
- **product_categories**: ‏(store_id، product_id، category_id).

### المرحلة 3: الثيمات والترجمة
- **locales**: code، name، direction، is_active.
- **store_locales**: store_id، locale_code.
- **translations**: store_id (‏NULL للمنصة)، locale_code، key، value. ‏`UNIQUE NULLS NOT DISTINCT (store_id, locale_code, key)`.
- **themes**: slug فريد، version، is_active، config_schema jsonb.
- **store_theme_config**: store_id فريد، theme_id، config_values jsonb.

### المرحلة 4: العملاء والطلبات والمواقع
- **countries, governorates, cities**: انظر `13-geo-data.md`.
- **store_customers**: store_id، user_id (فريدان معاً)، phone.
- **customer_addresses**: store_id، customer_id، country_id، governorate_id، city_id، address_line.
- **orders**: store_id، customer_id، order_number (فريد في المتجر)، status، is_locked، locked_at، total_amount، currency، shipping_address jsonb (نسخة وقت الطلب).
- **order_items**: store_id، order_id، product_id، variant_id، product_name jsonb، quantity (> 0)، unit_price. لا يوجد `orders.items`.
- **monthly_order_counters**: store_id، year، month، count (فريد: store_id, year, month). يُحدَّث بـ trigger عبر `INSERT ... ON CONFLICT DO UPDATE`.
- **notifications**: store_id، user_id، type، payload jsonb (تترجمه الواجهة)، read_at.

### المرحلة 5: المحفظة والتسعير
- **pricing_rules**: free_orders_per_month (الافتراضي 100)، extra_order_price، currency، is_active.
- **wallets**: merchant_id فريد، balance (≥ 0)، currency.
- **wallet_transactions**: wallet_id، type (credit/debit)، amount (> 0)، reference_type، reference_id، status. إلحاقي، وفريد على (reference_type, reference_id, type).
- **wallet_topup_requests**: merchant_id، method، amount، sender_name، sender_phone، receipt_image_url، status، reviewed_by، reviewed_at، rejection_reason.
- **الحجب**: الطلب الزائد عن الحد دون رصيد كافٍ يُقبل بـ `is_locked = true`.

### المرحلة 6: بوابات الدفع
- **store_payment_gateways**: store_id، provider، api_key_encrypted، api_secret_encrypted، config jsonb، is_active. التشفير في التطبيق (يؤكده Mohamed).

## Indexes
الحالية: القيود الفريدة، و`stores(merchant_id)`، و`user_id` في store_staff وuser_identities وrefresh_tokens وpassword_reset_tokens، و`audit_logs(store_id, created_at)`. كل FK في المراحل التالية يُفهرس، مع `(store_id, created_at DESC)` للطلبات.

## التشغيل
```sh
dbmate up
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f scripts/seed/001_rbac.sql
psql "$DATABASE_URL" -f db/tests/rls_test.sql
```

## البيئات والنسخ الاحتياطي
- لكل بيئة دور دخول عضو في `app_user` وآخر في `app_admin`، وكلمات المرور خارج Git.
- دور الـ migrations منفصل ويحتاج صلاحية إنشاء الأدوار.
- المقترح: `pg_dump -Fc` يومياً مع حفظ 14 يوماً خارج الخادم، وPITR في الإنتاج، واختبار استعادة شهرياً.
