# مرجع قوالب Karem (المسؤول: Karem)

يحدثه Karem بعد كل مهمة. آخر تحديث: 2026-12-30.

## القوالب
theme-1, theme-2, atelier, volt, bloom. تباين atelier وvolt وbloom سليم في الوضعين.
شهاب: luxe, pulse, nord, vibe. مدحت: حسب `docs/22-theme-visual-reference.md`.

## الأماكن (النظام المعتمد من Tarek)
| المكان (`frontend/src/`) | المحتوى |
|---|---|
| `features/theme-config/` | `model.ts` (الشكل)، `presets.ts`، الخطوط، `css-vars` |
| `features/theme-studio/` | المعرض وشاشة التخصيص |
| `features/storefront/` | تطبيق القالب على المتجر |
| `../backend/src/themes/config.ts` | التحقق في الخادم (يرفض ولا يصحح) |

- الإعداد يحمل `fonts { ar, en }`.
- `themes/<id>/tokens.json` في الجذر.
- `features/storefront-themes` و`app/theme-preview`: تجريبية موقوفة، لا يبنى عليها ولا تحذف.

## القاعدة
`themes`, `theme_purchases`, `store_theme_config` (config_values منشور، draft_values مسودة)، `store_media`.

## المفتوح
- مطابقة `submit_theme` مع `ThemeConfig`.
- مراجعة تنفيذ هويات شهاب الأربع عند وصولها.
- تجربة القوالب الخمسة في المتصفح.
