# Widgets

> المسؤول: Tarek. المسار: `frontend/src/widgets/`. كلها تدعم light/dark و RTL/LTR.

| المكون | Props | ملاحظات |
|--------|-------|---------|
| `Button` | `variant`: primary \| secondary، وخصائص `<button>` | `type="button"` افتراضياً |
| `FormField` | `label`, `error?`, `as`: input \| select، `options` مع select | يربط رسالة الخطأ بالحقل |
| `CheckboxGroup` | `legend`, `options[{value,label}]`, `selected`, `onChange`, `error?` | `<fieldset>` لاختيار متعدد |
| `FileField` | `label`، وخصائص `<input type="file">` | نصوص مترجمة |
| `DataTable` | `caption`, `columns[{key, header, value}]`, `rows`, `rowKey`، و `render?` لكل عمود, `pageSize?` | ترتيب وبحث وصفحات في المتصفح |
| `ToastProvider` / `useToast` | `toast(message, "success" \| "danger")` | النجاح يختفي بعد 6 ثوان، والخطأ يُغلق يدوياً |
| `EmptyState`, `LoadingState` | - | |
| `ErrorState` | `onRetry`, `messageKey?` | |
| `StatCard` | `label`, `value`, `change?{text, good}`, `comparedTo?` | التغير يذكر بم يقارن |
| `Modal`, `Drawer` | `open`, `title`, `onClose`, `children` | مبنيان على `<dialog>` |
| `ConfirmDialog` | `open`, `title`, `message`, `onConfirm`, `onClose` | |
| `Tabs` | `label`, `items[{key, title, content}]` | أسهم لوحة المفاتيح تراعي RTL |
| `Accordion` | `items[{key, title, content}]` | |
| `Breadcrumbs` | `items[{label, href?}]` | |
| `Avatar` | `name` | |
| `Badge` | `tone`, `children` | |
| `Tag` | `label`, `onRemove` | |
| `Preferences` | `languages`, `initialMode` | مبدّل اللغة والوضع |
| `PreferencesProvider` / `usePreferences` | `languages`, `initialMode` | حالة اللغة والوضع |
| `LanguageSelect` | `className?` | |
| `Menu` | `label`, `trigger`, `children` | لوحة منسدلة تغلق بـ Escape وبالضغط خارجها |
| `SegmentedControl` | `label`, `options[{value,label}]`, `value`, `onChange` | |
| `Icon` | `name`, `className?` | زخرفية ومخفية عن قارئ الشاشة |
| `SkipLink` | - | يقفز إلى العنصر بمعرف `CONTENT_ID` |
| `charts/AxisChart` | `title`, `kind`: bar \| line, `points`, `format`, `axis` | مع جدول بيانات بديل |
| `charts/BarList` | `title`, `items[{label,value}]` | توزيع بأشرطة أفقية |

## مثال
```tsx
<FormField label={t("showcase.storeName")} error={error} />
<DataTable caption={t("showcase.table")} columns={columns} rows={rows} rowKey={(r) => r.id} />
```

## لم يُبن بعد
`FilterBar` (ينتظر معاملات الفلترة في العقود). `Pagination` و `SearchBar` جزء من `DataTable`.
