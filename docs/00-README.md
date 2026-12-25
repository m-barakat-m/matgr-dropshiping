# Matgr Dropshipping — Documentation

## نظرة عامة
منصة متاجر إلكترونية متعددة التجار (Multi-Tenant E-commerce SaaS) على غرار Easy Orders.
كل تاجر له متجر أو أكثر بنطاق فرعي (subdomain) مستقل.

## الفريق
- Mohamed Barakat — Backend
- Tarek Mahmoud — Frontend
- Karem Osman — Database

## المستودع
https://github.com/m-barakat-m/matgr-dropshiping

## ترتيب البناء
الترتيب المعتمد للمراحل في `TEAM-PLAN.md`.

### الترتيب الأصلي
1. Auth & RBAC & Tenancy
2. Stores & Products
3. Themes & i18n
4. Orders & Pricing
5. Wallet & Topup
6. Payment Gateways
7. Customer Storefront
8. Admin Panel

## فهرس الملفات
| # | الملف | المسؤول الأساسي | الوصف |
|---|-------|-----------------|-------|
| 01 | architecture.md | Mohamed | معمارية النظام |
| 02 | api-contracts.md | Mohamed | عقود API |
| 03 | db-schema.md | Karem | Schema قاعدة البيانات |
| 04 | auth-rbac.md | Mohamed + Karem | الصلاحيات |
| 05 | theme-system.md | Mohamed + Tarek | الثيمات |
| 06 | i18n-system.md | Mohamed + Tarek | الترجمة |
| 07 | i18n-keys.md | Tarek | مفاتيح الترجمة |
| 08 | design-system.md | Tarek | نظام التصميم |
| 09 | widgets.md | Tarek | Widgets |
| 10 | pricing-orders.md | Mohamed + Karem | التسعير |
| 11 | wallet-shipping.md | Mohamed + Karem | المحفظة |
| 12 | payment-gateways.md | Mohamed + Karem | بوابات الدفع |
| 13 | geo-data.md | Karem | بيانات البلدان |
| 14 | event-bus.md | Mohamed | الأحداث |
| 15 | how-to-add-theme.md | Mohamed + Tarek | دليل قالب جديد |
| 16 | coding-standards.md | الجميع | معايير الكود |
| 17 | deployment.md | Mohamed + Karem | النشر |
| 18 | security.md | Mohamed | الأمان |
| 19 | testing-strategy.md | الجميع | الاختبار |
| 20 | glossary.md | الجميع | المصطلحات |

## قواعد التزامن
- قبل أي عمل: `git pull origin main`
- اقرأ الملفات المتعلقة بدورك
- أي تغيير في عقد → حدّث `/docs/` أولاً
- PR لكل ميزة + @mention
- لا تنتقل لميزة تالية قبل اختبار الحالية
