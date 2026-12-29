# Theme System

> المسؤولان: Tarek + Mohamed | الإصدار 2

## البنية
- القوالب: `theme-1, theme-2, atelier, volt, bloom`. قيمها الأساسية في `frontend/src/features/theme-config/presets.ts`.
- المصدر المعتمد لشكل الإعداد والتحقق: `theme-config/model.ts` (`ThemeConfig` و`parseConfig`).
- المتجر: `features/storefront/`. المعرض والتخصيص: `features/theme-studio/`.

## ما يخصصه التاجر
| الحقل | المحتوى |
|---|---|
| `colors.light`, `colors.dark` | 17 لوناً لكل وضع (`colorKeys`) |
| `font` | خط واحد للمتجر كله، من 10 عربية (بها اللاتيني) و10 إنجليزية |
| `sizes` | `heading, description, button, productText` بقيم `sm, md, lg, xl` |
| `corners` | `none, soft, round` |
| `sections` | ترتيب وإظهار `hero, banner, topProducts, latestProducts` |
| `navbar`, `hero` | النمط، وتثبيت النافبار، ونصوص الواجهة الرئيسية |
| `topProducts`, `latestProducts` | نمط البطاقة ونسبة الصورة والأعمدة والعدد |
| `banner`, `logo`, `footer` | النصوص والصور وبيانات التواصل |

## التطبيق
`themeVars` تحول الإعداد إلى CSS Variables حسب الوضع، و`store-theme.css` يطبقها. العميل يبدّل light/dark فقط.

## الأمان
- الخادم يطبق تحقق `parseConfig` نفسه: ألوان `#rrggbb`، قيم من قوائم مغلقة، نصوص حتى 300 حرف.
- الصور `https` أو `data:image` (png, jpeg, webp). الأخيرة مؤقتة إلى أن يجهز الرفع.
- لا CSS أو HTML حر. الخطوط مستضافة مع المشروع.

## المسودة والنشر والمعاينة
- المعاينة: iframe بعنوان `?preview=draft` أو `?preview=<themeId>`، ويقرأ الإعداد من التخزين.
- الحفظ حالياً في `localStorage` للمتصفح (`storage.ts`)، فلا يراه العملاء.
- المطلوب من الخادم: `GET/PATCH /stores/:storeId/theme` للمسودة، و`POST .../theme/publish`، و`GET /storefront/:subdomain` عام يعيد المنشور.
- تحذير عند تباين أقل من 4.5.
