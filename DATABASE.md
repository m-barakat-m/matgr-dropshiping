# مرجع قاعدة البيانات (المسؤول: Karem)

اقرأ هذا بدل تصفح `db/`. يحدثه Karem بعد كل مهمة. آخر تحديث: 2026-12-30.

## التشغيل والفحص
- `powershell -ExecutionPolicy Bypass -File scripts\test-db.ps1` (قاعدة مؤقتة تحذف بعد الاختبار).
- لا توجد قاعدة دائمة ولا `DATABASE_URL` في `.env` حالياً. الشكل: `postgres://matgr_api:PASSWORD@localhost:5432/matgr`. الإعداد في `docs/17-deployment-database.md`.
- ‏migrations ‏1-29 ناجحة على جهاز صاحب المشروع. 30-32 لم تُختبر بعد.

## الأماكن
| المكان | المحتوى |
|---|---|
| `db/migrations/` | SQL بصيغة dbmate، لا تعدل المنفذة |
| `db/tests/` | اختبار لكل مجال |
| `scripts/seed/` | الأدوار (001)، المواقع (002)، الشركات والمنصات (003) |
| `docs/03-db-schema.md` | تفاصيل الجداول |

## الاتصال والسياق
- التطبيق `app_user`، الأدمن `app_admin`، العامل `app_worker`. لا يتصل أحد بمالك الجداول.
- داخل كل transaction: `set_config('app.user_id' | 'app.merchant_id' | 'app.store_id', ..., true)`.

## الدوال
| المجال | الدوال (`app.`) |
|---|---|
| قبل معرفة المتجر | resolve_store, find_invitation, find_api_key, find_shipment |
| الطلبات | variant_price, shipping_price, apply_coupon, apply_loyalty, track_order, customer_history, top_products |
| المال (تاجر) | subscribe, purchase_theme, refresh_my_credit_limit |
| المال (أدمن) | review_topup, set_credit_limit, save_credit_tier |
| القوالب | submit_theme, review_theme |
| الإحصاء | store_stats, refresh_stats (worker), cod_delivery_stats, landing_funnel, record_page_view |

رموز الأخطاء: `P1001` طلب محظور، `P1002` كوبون مرفوض، `check_violation` نفاد كمية أو رصيد غير كاف.

## قواعد المال
- 100 طلب مجاني للتاجر شهرياً ثم جنيه للطلب حتى حد الدين، وما فوقه يحجب.
- الملغي قبل الشحن بلا رسوم. المحجوب الملغي يبقى محجوباً.
- الباقة 40$ شهرياً. الإحالة 20% للمباشرين. بيع القالب 50% لصاحبه.

## المفتوح
- `submit_theme` بصيغة قديمة (7 ألوان) ولا تطابق `ThemeConfig` (17 مفتاحاً).
- migration لمعرفات luxe, pulse, nord, vibe (مع شهاب).
- ضبط قاعدة الإنتاج عند توفر الخادم.
