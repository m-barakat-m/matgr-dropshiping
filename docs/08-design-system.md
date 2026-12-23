# Design System

> المسؤول: Tarek — مسودة

## الخط
`font-family: Tahoma, "Noto Kufi Arabic", system-ui, sans-serif;`
- Noto Kufi Arabic (رخصة OFL) يُستضاف مع المشروع ويُحمّل للأجهزة التي لا تملك Tahoma.
- لا نستضيف Tahoma نفسه.
- لوحتا التاجر والأدمن: الخط ثابت. واجهة العملاء: يختار التاجر من قائمة معتمدة.

## الألوان (Semantic tokens)
| Token | Light | Dark |
|-------|-------|------|
| `--color-bg` | #FFFFFF | #0F172A |
| `--color-surface` | #F8FAFC | #1E293B |
| `--color-text` | #0F172A | #F1F5F9 |
| `--color-text-muted` | #475569 | #94A3B8 |
| `--color-primary` | #1D4ED8 | #60A5FA |
| `--color-on-primary` | #FFFFFF | #0F172A |
| `--color-success` | #15803D | #4ADE80 |
| `--color-warning` | #B45309 | #FBBF24 |
| `--color-danger` | #B91C1C | #F87171 |
| `--color-border` | #E2E8F0 | #334155 |
| `--color-border-input` | #64748B | #64748B |

## المقاييس
- المسافات: 4, 8, 12, 16, 24, 32, 48, 64px
- الحجم: 12, 14, 16, 18, 20, 24, 30px — النص الأساسي 16px، وارتفاع السطر 1.6
- الحواف: sm 4, md 8, lg 12, full
- الظلال: sm, md, lg
- Breakpoints: sm 640, md 768, lg 1024, xl 1280, 2xl 1536

## قواعد
- Mobile-first، ومساحة اللمس 44px على الأقل.
- خصائص منطقية فقط (`ms-`, `me-`, `start`, `end`) لدعم RTL/LTR.
- حلقة focus ظاهرة بلون primary.
- التباين 4.5:1 للنص، و3:1 لحدود حقول الإدخال.
- لا قيم بصرية مباشرة في المكونات.
