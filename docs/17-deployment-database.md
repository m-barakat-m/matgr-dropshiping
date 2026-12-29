# نشر قاعدة البيانات

> المسؤول: Karem Osman.

## المتطلبات
PostgreSQL 15 أو أحدث (مختبر على 16)، وأداة dbmate.

## أول نشر
1. أنشئ قاعدة بترميز UTF8.
2. `dbmate up` بمستخدم الـ migrations (يحتاج صلاحية إنشاء الأدوار).
3. من جذر المشروع شغّل ملفات `scripts/seed` بالترتيب بـ psql.
4. أنشئ أدوار الدخول بـ `scripts/create-login-roles.sql`.

## اتصالات التطبيق
| المستخدم | العضوية | الاستخدام |
|---|---|---|
| matgr_api | app_user | طلبات التجار والعملاء |
| matgr_admin_api | app_admin | لوحة الأدمن |
| matgr_worker | app_worker | الأحداث والمهام |

لا يتصل التطبيق أبداً بمالك الجداول أو superuser، لأنه يتجاوز RLS.

## إعدادات بعد النشر
- `pricing_rules.usd_egp_rate`: الاشتراك متوقف حتى يُحدد.
- حدود فئات الدين بـ `app.save_credit_tier`.

## تحديث لاحق
نسخة احتياطية، ثم `dbmate up`. لا تُعدَّل migration منشورة.

## النسخ الاحتياطي والاستعادة
- `scripts/backup-db.ps1 -Database matgr -KeepDays 14` يومياً (Task Scheduler)، ثم تُنقل النسخ خارج الخادم.
- يتم النسخ بمستخدم superuser، حتى لا تمنع RLS قراءة البيانات.
- `scripts/restore-db.ps1` يستعيد إلى قاعدة جديدة فقط. اختبر الاستعادة شهرياً.
- على خادم جديد شغّل ملف `roles-*.sql` أولاً ثم أعد ضبط كلمات المرور.
- في الإنتاج على Linux استخدم `pg_dump -Fc` مع cron، ويُنصح بـ PITR.
