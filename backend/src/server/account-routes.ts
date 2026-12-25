import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomBytes } from 'node:crypto';
import { HttpError, readBody, send } from './http.ts';

/** أسعار تجريبية للتطوير. السعر الحقيقي وسعر الصرف من إعدادات الأدمن */
const PLANS = [
  { key: 'free', priceUsd: '0', priceEgp: '0' },
  { key: 'unlimited', priceUsd: '40', priceEgp: '2000.00' },
];

export function createAccountRoutes(webOrigin: string) {
  const subscriptions = new Map<string, { planKey: string; endsAt: string }>();
  const codes = new Map<string, string>();

  /** canPay يمثل وجود رصيد كافٍ. ترجع false إن لم يطابق المسار */
  return async function handle(
    request: IncomingMessage, response: ServerResponse, action: string, userId: string, canPay: boolean,
  ): Promise<boolean> {
    switch (action) {
      case 'GET /v1/plans':
        send(response, 200, PLANS);
        return true;
      case 'GET /v1/subscription':
        send(response, 200, subscriptions.get(userId) ?? null);
        return true;
      case 'POST /v1/subscription': {
        if ((await readBody(request)).planKey !== 'unlimited') throw new HttpError(409, 'SUBSCRIPTION_UNAVAILABLE');
        if (!canPay) throw new HttpError(409, 'INSUFFICIENT_BALANCE');
        const from = Date.parse(subscriptions.get(userId)?.endsAt ?? '') || Date.now();
        const endsAt = new Date(from + 30 * 86_400_000).toISOString();
        subscriptions.set(userId, { planKey: 'unlimited', endsAt });
        send(response, 204);
        return true;
      }
      case 'GET /v1/referral': {
        const code = codes.get(userId) ?? randomBytes(4).toString('hex').toUpperCase();
        codes.set(userId, code);
        send(response, 200, { code, url: `${webOrigin}/signup?ref=${code}` });
        return true;
      }
      case 'GET /v1/referral/commissions':
        send(response, 200, []);
        return true;
      default:
        return false;
    }
  };
}
