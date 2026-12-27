# Backend (خادم تطوير للمرحلة 1)

يتطلب Node 22.6 أو أحدث، دون تثبيت حزم.

```
npm run dev     # http://localhost:4000/v1
npm test
```

## رفع الصور (Cloudflare R2)
اضبط متغيرات البيئة قبل `npm run dev`، ولا تضع قيمها في أي ملف داخل المستودع:
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL`.

في إعدادات CORS للـ bucket: AllowedOrigins `http://localhost:3000`، AllowedMethods `PUT`، AllowedHeaders `content-type`.

في الواجهة أنشئ `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000/v1
```

- حساب تجريبي: `demo@matgr.test` / `demo-password` (يملك متجر `demo`).
- روابط التأكيد والاستعادة تظهر في طرفية الخادم.
- البيانات في الذاكرة وتضيع عند إعادة التشغيل.
- غير منفذ بعد: Google، وقاعدة البيانات، وArgon2id (scrypt مؤقتاً). Cookie دون `Secure` لأنه للتطوير فقط.
