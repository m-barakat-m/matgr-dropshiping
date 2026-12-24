# Backend (خادم تطوير للمرحلة 1)

يتطلب Node 22.6 أو أحدث، دون تثبيت حزم.

```
npm run dev     # http://localhost:4000/v1
npm test
```

في الواجهة أنشئ `frontend/.env.local`:

```
NEXT_PUBLIC_API_URL=http://localhost:4000/v1
```

- حساب تجريبي: `demo@matgr.test` / `demo-password` (يملك متجر `demo`).
- روابط التأكيد والاستعادة تظهر في طرفية الخادم.
- البيانات في الذاكرة وتضيع عند إعادة التشغيل.
- غير منفذ بعد: Google، وقاعدة البيانات، وArgon2id (scrypt مؤقتاً). Cookie دون `Secure` لأنه للتطوير فقط.
