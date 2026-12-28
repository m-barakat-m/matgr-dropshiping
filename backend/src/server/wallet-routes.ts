import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { r2Url, type R2Config } from '../storage/r2.ts';
import { HttpError, invalid, readBody, send, text } from './http.ts';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 5 * 1024 * 1024;
const METHODS = ['vodafone_cash', 'instapay'];

interface Topup {
  id: string; method: string; amount: string; senderName: string; senderPhone: string;
  status: 'pending' | 'approved' | 'rejected'; createdAt: string;
}
interface Wallet { topups: Topup[]; receipts: Set<string> }

/** محفظة لكل تاجر (في الذاكرة للتطوير). الأرقام تجريبية للحساب التجريبي */
export function createWalletRoutes(config: R2Config | undefined) {
  const wallets = new Map<string, Wallet>();

  /** ترجع false إن لم يطابق المسار */
  return async function handle(
    request: IncomingMessage, response: ServerResponse, action: string, userId: string, demo: boolean,
  ): Promise<boolean> {
    const wallet = wallets.get(userId) ?? { topups: [], receipts: new Set<string>() };
    wallets.set(userId, wallet);
    const balance = demo ? 200 : 0;
    const creditLimit = 100;

    switch (action) {
      case 'GET /v1/wallet':
        send(response, 200, { balance: balance.toFixed(2), creditLimit: creditLimit.toFixed(2),
          availableCredit: (balance + creditLimit).toFixed(2), lockedOrders: demo ? 1 : 0 });
        return true;
      case 'GET /v1/wallet/transactions':
        send(response, 200, demo ? [{ id: 'sample', type: 'topup', amount: '200.00', createdAt: '2026-12-01T10:00:00.000Z' }] : []);
        return true;
      case 'GET /v1/wallet/topup-requests':
        send(response, 200, wallet.topups);
        return true;
      case 'POST /v1/wallet/receipts/upload-url': {
        // الإيصالات مستندات مالية: bucket خاص فقط
        if (!config?.privateBucket) throw new HttpError(503, 'UPLOADS_UNAVAILABLE');
        const body = await readBody(request);
        const contentType = text(body, 'contentType');
        const extension = TYPES[contentType];
        if (!extension) throw invalid('contentType');
        const size = body.size;
        if (!Number.isInteger(size) || (size as number) < 1 || (size as number) > MAX_BYTES) throw invalid('size');
        if (wallet.receipts.size >= 20) throw new HttpError(429, 'RATE_LIMITED');
        const key = `receipts/${userId}/${randomUUID()}.${extension}`;
        wallet.receipts.add(key);
        const uploadUrl = r2Url({ ...config, bucket: config.privateBucket }, 'PUT', key,
          { 'content-type': contentType, 'content-length': String(size) });
        send(response, 201, { key, uploadUrl, headers: { 'Content-Type': contentType } });
        return true;
      }
      case 'POST /v1/wallet/topup-requests': {
        const body = await readBody(request);
        const method = text(body, 'method');
        if (!METHODS.includes(method)) throw invalid('method');
        const amount = text(body, 'amount', 1, 12);
        if (!/^\d{1,7}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0) throw invalid('amount');
        const senderName = text(body, 'senderName', 2, 100);
        const senderPhone = text(body, 'senderPhone', 8, 20);
        // المفتاح يُستهلك مرة واحدة
        if (!wallet.receipts.delete(text(body, 'receiptKey', 1, 200))) throw invalid('receiptKey');
        const topup: Topup = { id: randomUUID(), method, amount, senderName, senderPhone,
          status: 'pending', createdAt: new Date().toISOString() };
        wallet.topups.push(topup);
        send(response, 201, topup);
        return true;
      }
      default:
        return false;
    }
  };
}
