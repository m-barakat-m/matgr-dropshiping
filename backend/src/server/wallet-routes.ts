import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { formatDecimal, parseMillis, type PlatformState } from '../admin/platform-state.ts';
import { r2Url, type R2Config } from '../storage/r2.ts';
import { HttpError, invalid, readBody, send, text } from './http.ts';

const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX_BYTES = 5 * 1024 * 1024;
const METHODS = ['vodafone_cash', 'instapay'];

interface WalletRoutesDeps {
  state: PlatformState;
  config: R2Config | undefined;
  storesOfMerchant: (merchantId: string) => readonly { id: string; ownerUserId: string }[];
  lockedCountOf: (storeIds: ReadonlySet<string>) => number;
}

/** محفظة التاجر مربوطة بحالة المنصة المشتركة لتتزامن مباشرة مع قرارات الأدمن */
export function createWalletRoutes(deps: WalletRoutesDeps) {
  const { state, config, storesOfMerchant, lockedCountOf } = deps;

  /** ترجع false إن لم يطابق المسار */
  return async function handle(
    request: IncomingMessage,
    response: ServerResponse,
    action: string,
    userId: string,
    demo: boolean,
    account?: { name: string; email: string },
  ): Promise<boolean> {
    const wallet = state.walletOfUser(userId, account?.name, account?.email, demo);

    switch (action) {
      case 'GET /v1/wallet': {
        const storeIds = new Set(storesOfMerchant(wallet.merchantId).map((s) => s.id));
        send(response, 200, {
          balance: formatDecimal(wallet.balanceMillis, 2),
          creditLimit: formatDecimal(wallet.creditLimitMillis, 2),
          availableCredit: formatDecimal(wallet.balanceMillis + wallet.creditLimitMillis, 2),
          lockedOrders: lockedCountOf(storeIds),
        });
        return true;
      }
      case 'GET /v1/wallet/transactions':
        send(response, 200, wallet.transactions);
        return true;
      case 'GET /v1/wallet/topup-requests':
        send(response, 200, wallet.topups.map(({ id, method, amount, senderName, senderPhone, status, rejectionReason, createdAt }) => ({
          id, method, amount, senderName, senderPhone, status, rejectionReason, createdAt,
        })));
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
        const uploadUrl = r2Url(
          { ...config, bucket: config.privateBucket },
          'PUT',
          key,
          { 'content-type': contentType, 'content-length': String(size) },
        );
        send(response, 201, { key, uploadUrl, headers: { 'Content-Type': contentType } });
        return true;
      }
      case 'POST /v1/wallet/topup-requests': {
        const body = await readBody(request);
        const method = text(body, 'method');
        if (!METHODS.includes(method)) throw invalid('method');
        const amount = text(body, 'amount', 1, 12).trim();
        const amountMillis = parseMillis(amount, 2);
        if (amountMillis === null || amountMillis <= 0) throw invalid('amount');
        const senderName = text(body, 'senderName', 2, 100).trim();
        const senderPhone = text(body, 'senderPhone', 8, 20).trim();
        // المفتاح يُستهلك مرة واحدة
        const receiptKey = text(body, 'receiptKey', 1, 200);
        if (!wallet.receipts.delete(receiptKey)) throw invalid('receiptKey');
        const receiptImageUrl = body.receiptImageUrl === undefined ? '' : text(body, 'receiptImageUrl', 1, 500).trim();
        const topup = {
          id: randomUUID(),
          merchantId: wallet.merchantId,
          merchant: state.merchants.get(wallet.merchantId)?.name ?? account?.name ?? userId,
          method,
          amount: formatDecimal(amountMillis, 2),
          senderName,
          senderPhone,
          receiptImageUrl,
          status: 'pending' as const,
          rejectionReason: null,
          reviewedBy: null,
          reviewedAt: null,
          createdAt: new Date().toISOString(),
        };
        wallet.topups.push(topup);
        for (const s of storesOfMerchant(wallet.merchantId)) {
          state.pushNotification({
            storeId: s.id,
            userId: s.ownerUserId,
            type: 'wallet.topup_requested',
            payload: { requestId: topup.id, amount: topup.amount, method: topup.method },
          });
        }
        send(response, 201, topup);
        return true;
      }
      default:
        return false;
    }
  };
}
