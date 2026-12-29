# مرجع الواجهة (المسؤول: Tarek)

اقرأ هذا بدل تصفح `frontend/`. يحدثه Tarek بعد كل مهمة. آخر تحديث: 2026-12-30.

## التشغيل والفحص
- `cd frontend` ثم `npm run dev`. الفحص قبل أي PR: `npm run check`.
- بلا `NEXT_PUBLIC_API_URL` تعمل الشاشات ببيانات تجريبية (معاينة). مع `http://localhost:4000/v1` تتصل بالخادم.

## الأماكن
| المكان | المحتوى |
|---|---|
| `src/app/` | المسارات فقط: `dashboard/`، `store/[subdomain]/`، `admin/`، وصفحات الدخول |
| `src/features/<ميزة>/` | كل ميزة: `api.ts` (الطلبات)، `model.ts` (المنطق)، `sample.ts` (المعاينة)، والمكونات |
| `src/widgets/` | مكونات مشتركة (Button, FormField, DataTable, Modal, ConfirmDialog, StateViews, Toast) |
| `src/lib/` | `api.ts` (العميل والجلسة)، `useResource.ts` |
| `../locales/{ar,en}/translation.json` | كل النصوص |
| `tests/` | اختبارات Vitest |

## ميزات `src/features`
auth، session، dashboard، stores، products، categories، coupons، shipping، orders، stats، analytics، wallet، plans، referral، gateways، team، roles، audit، settings، help، storefront (واجهة المتجر)، customer (حساب العميل)، tracking، theme-config (شكل القالب وpresets والخطوط)، theme-studio (المعرض والتخصيص)، admin (ياسر)، customers (حسام، غير مرفوع).

## قواعد ملزمة
- لا نص ثابت: `t('key')`. لا قيمة لون أو خط ثابتة: tokens من `app/globals.css`.
- TypeScript strict. المنطق منفصل عن المكونات. لا كود ميت.
- ممنوع الشرطة الطويلة كفاصل (يفحصها `tests/text-style.test.ts`).
- خط اللوحة: Tahoma ثم Noto Sans Arabic.
- كل صفحة متجر داخل `StorefrontShell`. الشاشات: عربي وإنجليزي، فاتح وداكن، 360، وحالات تحميل وفراغ وخطأ.
- العقود: `docs/02-api-contracts.md`. المكونات: `docs/09-widgets.md`. القوالب: `docs/05-theme-system.md`.

## المفتوح
- مراجعة ودمج عمل ياسر وحسام (`YASSER.md`، `HOSSAM.md`).
- رابط Webhook للبوابات، وشاشات الشحن والأفلييت.
- توحيد حقل خط القالب (`font` أو `fonts`) بعد قرار صاحب المشروع.
