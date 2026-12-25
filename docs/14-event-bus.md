# Event Bus

> **المسؤول:** Mohamed Barakat. يراجع Karem ما يخص قاعدة البيانات.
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
