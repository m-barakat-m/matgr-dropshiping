# Database Schema

> **المسؤول:** Karem Osman
> **القاعدة:** أي تغيير في Schema يُوثّق هنا أولاً + Migration جديدة.

PostgreSQL 15+ (يُختبر على 16). ‏Drizzle للاستعلامات، والـ migrations ‏SQL في `db/migrations` بأداة dbmate (up/down).

## استراتيجية العزل
- Shared Schema + `store_id` + RLS: ‏migrations واحدة وتطوير أسرع، مع عزل تفرضه قاعدة البيانات.
- كل جدول تابع لمتجر فيه `store_id` مفهرس. الهوية عامة، والمحفظة تُعزل بـ `merchant_id`.
- السياق يُضبط لكل transaction: `app.user_id`, `app.merchant_id`, `app.store_id`. غيابه يعني لا صفوف.
- التطبيق يتصل بعضو في `app_user` لا يملك الجداول. لا نستخدم `FORCE ROW LEVEL SECURITY` لأنه يعطل دوال SECURITY DEFINER إن لم يكن المالك superuser.
- `app_admin` للوحة الأدمن، و`app_worker` لعامل الأحداث.
- قاعدة البيانات تثق بالسياق الذي يضبطه الـ backend، والصلاحيات تُفحص في التطبيق.

## قرارات عامة
- المعرّفات `uuid`، والتواريخ `timestamptz`، والمبالغ `numeric(14,3)`.
- الحالات `text` مع `CHECK`.
- المحتوى المترجم `jsonb` بمفتاح اللغة. لا أعمدة `name_ar` / `name_en`. لغة المتجر الافتراضية إلزامية.
- العلاقات بين جداول المتجر بمفاتيح مركبة `(store_id, id)`.
- الجلسات في `refresh_tokens` فقط.
- الصلاحيات من `roles` / `role_permissions` فقط.

## المرحلة 1: Auth & Tenancy
| الجدول | الأعمدة الرئيسية | RLS |
|---|---|---|
| users | email فريد، full_name، password_hash، locale، is_active | لا |
| user_identities | user_id، provider، provider_user_id | لا |
| merchants | user_id فريد، business_name | لا |
| refresh_tokens | user_id، family_id، token_hash، expires_at، used_at، revoked_at | لا |
| password_reset_tokens, email_verification_tokens | user_id، token_hash، expires_at، used_at | لا |
| permissions, platform_admins | RBAC المنصة | لا |
| roles | store_id (‏NULL لأدوار النظام)، key، name (للمخصصة)، scope | نعم |
| role_permissions | role_id، permission_id | نعم |
| stores | merchant_id، name، subdomain، status، logo_url، default_locale، currency، settings | نعم |
| store_staff | store_id، user_id، accepted_at | نعم |
| store_staff_roles | store_id، staff_id، role_id | نعم |
| invitations, invitation_roles | email (‏NULL للرابط)، token_hash، status، expires_at، الأدوار | نعم |
| audit_logs | store_id، actor، action، target، metadata، ip (إلحاقي) | نعم |
| outbox_events | انظر `14-event-bus.md` | نعم |

قيود الأمان:
- لا يُسند لعضو دور يخص متجراً آخر.
- الدور المخصص لا يأخذ `store:delete` ولا صلاحيات `admin:*`.
- التطبيق لا يستطيع تعديل `stores.status` ولا `merchant_id`.
- المستخدم يقرأ الأدوار المخصصة المسندة إليه في أي متجر (لأجل `/auth/me`).

دوال ما قبل تحديد المستأجر: `app.resolve_store(subdomain)` و`app.find_invitation(token_hash)`.

## المرحلة 2: المتاجر والمنتجات
مكتوبة، ولا يُبنى عليها قبل نجاح اختبارات المرحلة 1. كل جداولها بـ `store_id` وRLS.

| الجدول | الأعمدة الرئيسية |
|---|---|
| categories | parent_id، slug، name jsonb، sort_order |
| products | slug، name jsonb، description jsonb، base_price، images jsonb، is_active |
| product_categories | product_id، category_id |
| product_variants | product_id، sku، price (يقبل NULL)، stock (≥ 0)، is_default |
| product_options | product_id، name jsonb |
| product_option_values | option_id، value jsonb، price_override (يقبل NULL) |
| variant_option_values | product_id، variant_id، option_id، option_value_id (قيمة واحدة لكل خاصية) |

- **السعر:** `app.variant_price(variant_id)`: سعر التوليفة، ثم أعلى `price_override` بين قيمها (**ينتظر تأكيد صاحب المشروع**)، ثم `base_price`.
- المخزون على الـ variants فقط. المنتج بلا خيارات له variant واحد `is_default`، ينشئه التطبيق.

## المراحل التالية (تصميم، بلا migrations بعد)

### المرحلة 3: الثيمات والترجمة
منفذ (migration ‏11) مع notifications و store_payment_gateways.
- **locales**: code، name، direction، is_active. و**store_locales**: store_id، locale_code.
- **translations**: store_id (‏NULL للمنصة)، locale_code، key، value. ‏`UNIQUE NULLS NOT DISTINCT`.
- **themes**: slug، version، is_active، config_schema jsonb.
- **store_theme_config**: store_id فريد، theme_id، config_values jsonb.

### المرحلة 4: العملاء والطلبات والمواقع
- **منفذ (migrations ‏7 و8):**
  - **customers**: store_id، email، full_name، phone، password_hash، locale، is_active. حساب مستقل لكل متجر، تفرد (store_id, email)، RLS. ‏`audit_logs.actor_type` يقبل `customer`.
  - **customer_refresh_tokens** و**customer_password_reset_tokens**: بـ store_id وRLS.
  - **countries, governorates, cities**: عامة بلا RLS، انظر `13-geo-data.md`.
- **customer_addresses**: store_id، customer_id، country_id، governorate_id، city_id، address_line.
- **orders**: store_id، customer_id، order_number، status، is_locked، locked_at، total_amount، currency، shipping_address jsonb، confirmed_at، shipped_at، delivered_at، returned_at، cancelled_at، cancel_reason، cancelled_by.
  - **منفذ (migration ‏9)** مع customer_addresses و order_items و store_order_sequences و monthly_order_counters، وبه customer_name و customer_phone (نسخة وقت الطلب).
  - status: pending, confirmed, processing, shipped, delivered, returned, cancelled, refunded (جمع العقود وطلب مؤشر العميل). وcancelled_by: customer أو merchant.
  - التواريخ يملؤها trigger عند تغيير الحالة، وانتقالات الحالة يفحصها الـ backend.
  - التطبيق يعدّل status و cancel_reason و cancelled_by و shipping_address فقط، ولا يفك الحجب.
  - المؤشر من `app.customer_history(order_id)`، ويطابق العميل بالحساب أو بالهاتف.
  - متجر له طلبات لا يُحذف.
  - cancel_reason رمز ثابت، منه `unreachable` (تعذر التأكيد).
  - فهرس (store_id, customer_id, status).
- **مؤشر العميل** (يُحسب عند القراءة من طلباته السابقة في نفس المتجر، تحت RLS): confirmed = له confirmed_at؛ unconfirmed = ألغاه العميل قبل الشحن أو تعذر تأكيده؛ received = delivered؛ refused = returned. إلغاء التاجر لأسباب أخرى لا يُحتسب.
- الطلب المحجوب: الـ backend لا يعيد بيانات العميل ولا سجله.
- **order_items**: store_id، order_id، product_id، variant_id، product_name jsonb، quantity، unit_price.
- **monthly_order_counters**: لكل **تاجر** (merchant_id, year, month) بتوقيت Africa/Cairo، ويُحدَّث بـ trigger.
- **notifications**: store_id، user_id، type، payload jsonb، read_at.

**اختبار الاستيراد:** `scripts/seed/002_geo.sql` يُشغَّل بـ psql من جذر المشروع.

### المرحلة 5: المحفظة والتسعير
- **pricing_rules**: free_orders_per_month (الافتراضي 100)، extra_order_price، currency، is_active.
- منفذ (migration ‏10)، والتفاصيل في `11-wallet-shipping.md`. **topup_methods**: key، is_active.
- **wallets**: merchant_id (PK)، balance (قد يكون سالباً)، credit_limit (≥ 0)، currency. حد الدين يُفحص عند الخصم.
- **wallet_transactions**: merchant_id، type، amount (> 0)، balance_after، reference_type، reference_id. إلحاقي، وفريد على (reference_type, reference_id, type).
- **wallet_topup_requests**: merchant_id، method، amount، sender_name، sender_phone، receipt_image_url، status، reviewed_by، reviewed_at، rejection_reason.
- **الحجب**: إذا تجاوز الخصم الرصيد مع حد الدين، يُقبل الطلب بـ `is_locked = true`.

### المرحلة 6: بوابات الدفع
- **store_payment_gateways**: store_id، provider، api_key_encrypted، api_secret_encrypted، config jsonb، is_active. التشفير في التطبيق.

## إضافات migrations ‏12-14
- **credit_tiers**: min_topup، credit_limit. وفي wallets: limit_override، tier_month. انظر `11-wallet-shipping.md`.
- **store_daily_stats** (materialized view): تُقرأ بـ `app.store_stats` فقط، وتُحدث بـ `app.refresh_stats` من العامل.
- **المخزون:** يُحجز ذرياً عند إدراج بند الطلب، ويعود عند cancelled أو returned. طلب أُرجع مخزونه لا يُعاد فتحه.
- **orders.idempotency_key** فريد داخل المتجر.

## إضافات migrations ‏15-16
- **الشحن:** store_country_shipping، shipping_zones، shipping_zone_governorates (المحافظة في مجموعة واحدة)، وorders.shipping_fee. السعر من `app.shipping_price`: المجموعة ثم الدولة.
- **الباقة:** plans، subscriptions، وpricing_rules.usd_egp_rate. المشترك لا يُخصم منه رسم الطلب.
- **الإحالة:** merchants.referral_code و referred_by (ثابتان)، وreferral_commissions.

## إضافة migration ‏19 (الضيف والتتبع)
- الشراء دون حساب مسموح: `orders.customer_id` يقبل NULL.
- `customer_phone` بصيغة E.164 (مثل `+201000000000`) ويفرضها قيد.
- `processing_at`، وقيم `cancel_reason`: unreachable, customer_request, out_of_stock, other.
- التتبع: `app.track_order(order_number, phone)` داخل المتجر الحالي.

## إضافات migrations ‏17-18
- **الحماية:** store_blocked_phones، store_blocked_ips، store_blocked_countries، وorders.client_ip و client_country. الطلب المحظور يُرفض بالرمز `P1001`.
- **data_jobs:** استيراد وتصدير في الخلفية، يحدث حالتها `app_worker`.
- **الكوبونات:** coupons، coupon_redemptions، وorders.coupon_id و discount_amount. تُطبق بـ `app.apply_coupon(order_id, code)` بعد إدراج البنود، والخطأ `P1002`.

## إضافة migration ‏20 (زيادة المبيعات)
- **product_relations:** cross_sell و up_sell بين منتجات نفس المتجر.
- **landing_pages** و **landing_page_stats** و orders.landing_page_id. الزيارة تُسجل بـ `app.record_page_view`.
- **loyalty_rules:** خصم حسب الطلبات المستلمة بنفس الهاتف. `app.apply_loyalty(order_id)` بعد البنود، ولا يجتمع مع كوبون.

## إضافات migrations ‏21-22
- **الإعلانات:** store_ad_integrations (meta, tiktok)، ad_events بمنع تكرار `event_id`.
- **الإحصاء:** orders.payment_method، `app.cod_delivery_stats(from, to)`، `app.landing_funnel(from, to)`.
- **الشحن:** carriers، store_carrier_accounts، shipments (شحنة نشطة واحدة)، shipment_events، `app.find_shipment`.
- **المنصات:** external_connections، external_product_links، external_order_links، store_api_keys، `app.find_api_key`.

## إضافات migrations ‏23-24
- **external_platforms:** دليل المنصات، وexternal_connections يشير إليه. الشركات والمنصات في `scripts/seed/003_integrations.sql`.
- **الأداء:** فهارس المفاتيح الأجنبية الناقصة، و`cod_delivery_stats` يصفي بمدى يستخدم الفهرس.
- النشر والنسخ الاحتياطي في `17-deployment-database.md`.

## سوق القوالب (migration ‏28)
- **themes:** owner_merchant_id، status (pending, approved, rejected)، price_egp، definition (ألوان hex وتخطيط من قائمة، بلا كود).
- **theme_purchases**، والشراء من رصيد موجب، وتُحسب عليه عمولة الإحالة.
- الدوال: `app.submit_theme(slug, definition)`، `app.review_theme(id, approve, price, reason)`، `app.purchase_theme(id)`.

## إضافات migrations ‏30-31
- store_payment_gateways: mode، verified_at، key_version. store_theme_config: draft_values، published_at.
- store_media (logo واحد، وبانرات)، وstores.country_id.
- migration ‏32: `app.top_products(limit)` للأكثر طلباً.

## Indexes
القيود الفريدة، ومفاتيح البحث في المرحلة 1 (user_id، family_id، role_id، `audit_logs(store_id, created_at)`، فهرس جزئي للأحداث)، وفي المرحلة 2 `products(store_id, created_at)` ومفاتيح الربط.

## الاختبار محلياً (يحتاج PostgreSQL 15+، بلا Docker)
```powershell
powershell -ExecutionPolicy Bypass -File scripts\test-db.ps1
```

## البيئات والنسخ الاحتياطي
- لكل بيئة أدوار دخول أعضاء في `app_user` و`app_admin` و`app_worker`، وكلمات المرور خارج Git.
- دور الـ migrations منفصل ويحتاج صلاحية إنشاء الأدوار.
- المقترح: `pg_dump -Fc` يومياً مع حفظ 14 يوماً خارج الخادم، وPITR في الإنتاج، واختبار استعادة شهرياً.
