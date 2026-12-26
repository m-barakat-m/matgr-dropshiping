# Event Bus

> **المسؤول:** Karem Osman (قرار صاحب المشروع 2026-12-24)، بالتنسيق مع Mohamed صاحب المسودة الأولى.
> **الحالة:** مسودة المرحلة 1.

## الآلية
- يُحفظ الحدث في جدول `outbox_events` داخل نفس transaction العملية، ثم ينقله عامل إلى BullMQ.
- التسليم «مرة على الأقل»، لذلك يمنع المستهلك التكرار بـ `eventId`.

## الغلاف
```json
{ "eventId": "uuid", "type": "store.created", "version": 1, "occurredAt": "ISO-8601",
  "storeId": "uuid|null", "actorId": "uuid|null", "payload": {} }
```
لا تُوضع كلمات مرور أو رموز خام أو أسرار بوابات في الأحداث.

## أحداث المرحلة 1
| Event | Payload | المستهلك |
|---|---|---|
| `user.registered` | userId | إرسال تأكيد البريد |
| `auth.password_reset_requested` | userId | إرسال البريد |
| `auth.refresh_reused` | userId | سجل التدقيق |
| `store.created` | storeId, subdomain | تهيئة المتجر |
| `staff.invited` | invitationId | إرسال الدعوة |
| `staff.joined` / `staff.removed` | userId | سجل التدقيق |

الرموز التي يحتاجها البريد تمر في job مشفر قصير العمر، لا في الحدث.

## قاعدة البيانات
جدول `outbox_events`: id (= eventId)، type، version، store_id، actor_id، payload، occurred_at، available_at، processed_at، attempts، last_error.

- التطبيق (`app_user`) يُدرج فقط، ولمتجره الحالي أو بـ `store_id = NULL`. لا تستخدم `RETURNING`.
- العامل يتصل بعضو في `app_worker` ويقرأ ويحدّث:
```sql
SELECT * FROM outbox_events
WHERE processed_at IS NULL AND available_at <= now()
ORDER BY available_at
LIMIT 100 FOR UPDATE SKIP LOCKED;
```
- عند الفشل: زد `attempts` وأخّر `available_at` بتدرج متزايد.
- تُحذف الأحداث المعالجة بعد 30 يوماً.
