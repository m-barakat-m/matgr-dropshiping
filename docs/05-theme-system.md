# Theme System

> المسؤولان: Tarek + Mohamed | الإصدار 2

## البنية
- القوالب: `theme-1, theme-2, atelier, volt, bloom, nexus, lumina`. قيمها الأساسية في `frontend/src/features/theme-config/presets.ts`.
- المصدر المعتمد لشكل الإعداد والتحقق: `theme-config/model.ts` (`ThemeConfig` و`parseConfig`).
- المتجر: `features/storefront/`. المعرض والتخصيص: `features/theme-studio/`.

## ما يخصصه التاجر
| الحقل | المحتوى |
|---|---|
| `colors.light`, `colors.dark` | 17 لوناً لكل وضع (`colorKeys`) |
| `fonts` | خطان يختارهما المتجر: `ar` من 10 عربية و`en` من 10 إنجليزية (قرار صاحب المشروع 2026-12-29، يلغي الخط الواحد) |
| `sizes` | `heading, description, button, productText` بقيم `sm, md, lg, xl` |
| `corners` | `none, soft, round` |
| `sections` | ترتيب وإظهار الأقسام الأساسية (`hero, banner, topProducts, latestProducts`) والاختيارية (`slider, drop, banners`) |
| `navbar`, `hero` | النمط، وتثبيت النافبار، ونصوص الواجهة الرئيسية |
| `topProducts`, `latestProducts` | نمط البطاقة، نسبة الصورة، الأعمدة (`2, 3, 4`)، العدد، والتحكم في عناصر البطاقة (`elements`: السعر، الشارة، زر السلة، الوصف، التقييم) |
| `banner`, `banners` | بانر أساسي أو قائمة بانرات متعددة بأحجام (`sm, md, lg, full`) مع صورة وعنوان ونص ورابط |
| `slider` | سلايدر تلقائي (`autoplay, intervalMs: 1500..15000`) مرتبط بمنتج (`productId`) وصور `slides[]` |
| `drop` | قسم إسقاط مرتبط بحملة إعلانية (`campaignKey, title, text, ctaLabel, ctaUrl, endsAt, productIds[]`) |
| `ticker` | شريط أخبار متحرك (`position: aboveNavbar | belowNavbar | afterSection`, `afterSection`, `speed: slow | normal | fast`, `items[]`) |
| `logo`, `footer` | بيانات التواصل، روابط `facebook, instagram, tiktok, youtube`، وقائمة `socials[]` مرنة (إضافة، حذف، استبدال الرابط والأيقونة) |

## التطبيق
`themeVars` تحول الإعداد إلى CSS Variables حسب الوضع، و`store-theme.css` يطبقها. العميل يبدّل light/dark فقط.

## الأمان
- الخادم يطبق تحقق `parseConfig` نفسه: ألوان `#rrggbb`، قيم من قوائم مغلقة، نصوص حتى 300 حرف.
- الصور `https` أو `data:image` (png, jpeg, webp). الأخيرة مؤقتة إلى أن يجهز الرفع.
- لا CSS أو HTML حر. الخطوط مستضافة مع المشروع.
- رفع وسائط القالب عبر R2 (`POST /stores/:storeId/theme/media/upload-url`) يدعم `kind: logo | banner | social | slider` بحد أقصى 2MB.

## المسودة والنشر والمعاينة
- المعاينة: iframe بعنوان `?preview=draft` أو `?preview=<themeId>`، ويقرأ الإعداد من التخزين.
- مع الخادم: تُحفظ المسودة تلقائياً، و"نشر" ينشرها، وتُرفع الصور إلى التخزين، والزائر يقرأ المنشور من `GET /storefront/:subdomain`.
- دون مساراته (أو في وضع المعاينة): الحفظ في `localStorage`، فلا يراه العملاء.
- الخادم يقبل `fonts: { ar, en }` و`sizes` بدل `typography` (نُفذ 2026-12-29).
- تحذير عند تباين أقل من 4.5.
