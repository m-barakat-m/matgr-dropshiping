# Widgets

> المسؤول: Tarek. المسار: `frontend/src/widgets/`. كلها تدعم light/dark و RTL/LTR.

| المكون | Props | ملاحظات |
|--------|-------|---------|
| `Button` | `variant`: primary \| secondary، وخصائص `<button>` | `type="button"` افتراضياً |
| `FormField` | `label`, `error?`, `as`: input \| select، `options` مع select | يربط رسالة الخطأ بالحقل |
| `FileField` | `label`، وخصائص `<input type="file">` | نصوص مترجمة |
| `DataTable` | `caption`, `columns[{key, header, value}]`, `rows`, `rowKey`, `pageSize?` | ترتيب وبحث وصفحات في المتصفح |
| `ToastProvider` / `useToast` | `toast(message, "success" \| "danger")` | تُغلق يدوياً |
| `EmptyState`, `LoadingState` | — | |
| `ErrorState` | `onRetry` | |
| `Preferences` | `languages`, `initialMode` | مبدّل اللغة والوضع |

## مثال
```tsx
<FormField label={t("showcase.storeName")} error={error} />
<DataTable caption={t("showcase.table")} columns={columns} rows={rows} rowKey={(r) => r.id} />
```

## لم يُبن بعد
StatCard, Modal, Drawer, ConfirmDialog, FilterBar, Tabs, Accordion, Breadcrumbs, Avatar, Badge, Tag.
`Pagination` و `SearchBar` جزء من `DataTable` حالياً.
