# Frontend

Next.js 16 + TypeScript strict. يتطلب Node 22.

```bash
cd frontend
npm ci
npm run dev        # http://localhost:3000
npm run check      # قبل كل PR
```

## الربط بالخادم
ضع `NEXT_PUBLIC_API_URL=http://localhost:4000/v1` في `frontend/.env.local`.
دونه تعمل الشاشات كمعاينة ببيانات تجريبية. يجب أن يسمح الخادم بـ CORS مع credentials لعنوان الواجهة.
