import type { IncomingMessage, ServerResponse } from 'node:http';
import { randomUUID } from 'node:crypto';
import { formatCents2, formatDecimal, formatRate4, type PlatformState } from '../admin/platform-state.ts';
import { HttpError, readBody, send } from './http.ts';

interface AccountRoutesDeps {
  webOrigin: string;
  state: PlatformState;
  isUnlimitedActive: () => boolean;
}

export function createAccountRoutes(deps: AccountRoutesDeps) {
  const { webOrigin, state, isUnlimitedActive } = deps;

  /** canPay يمثل وجود رصيد كافٍ (للتوافق مع التطوير). ترجع false إن لم يطابق المسار */
  return async function handle(
    request: IncomingMessage,
    response: ServerResponse,
    action: string,
    userId: string,
    canPay: boolean,
    account?: { name: string; email: string },
  ): Promise<boolean> {
    const merchant = state.ensureMerchant(userId, account?.name ?? userId, account?.email ?? '', canPay);

    switch (action) {
      case 'GET /v1/plans':
        send(response, 200, [
          { key: 'free', priceUsd: '0.00', priceEgp: '0.00' },
          {
            key: 'unlimited',
            priceUsd: formatCents2(state.pricing.unlimitedPriceUsdCents),
            priceEgp: formatDecimal(state.unlimitedPriceMillis(), 2),
          },
        ]);
        return true;
      case 'GET /v1/subscription': {
        const current = state.activeSubscriptionOf(merchant.id);
        send(response, 200, current ? { planKey: current.planKey, endsAt: current.endsAt } : null);
        return true;
      }
      case 'POST /v1/subscription': {
        if ((await readBody(request)).planKey !== 'unlimited' || !isUnlimitedActive()) {
          throw new HttpError(409, 'SUBSCRIPTION_UNAVAILABLE');
        }
        const priceMillis = state.unlimitedPriceMillis();
        const wallet = state.ensureWallet(merchant.id);
        if (!canPay) {
          if (wallet.balanceMillis < priceMillis) throw new HttpError(409, 'INSUFFICIENT_BALANCE');
          const nowIso = new Date().toISOString();
          wallet.balanceMillis -= priceMillis;
          wallet.updatedAt = nowIso;
          wallet.transactions.push({
            id: randomUUID(),
            type: 'subscription',
            amount: formatDecimal(priceMillis, 2),
            balanceAfter: formatDecimal(wallet.balanceMillis, 2),
            referenceType: 'subscription',
            referenceId: randomUUID(),
            createdAt: nowIso,
          });
        }
        const current = state.activeSubscriptionOf(merchant.id);
        const from = (current ? Date.parse(current.endsAt) : 0) || Date.now();
        const startsAt = new Date(from).toISOString();
        const endsAt = new Date(from + 30 * 86_400_000).toISOString();
        state.subscriptions.push({
          id: randomUUID(),
          merchantId: merchant.id,
          merchantName: merchant.name,
          planKey: 'unlimited',
          priceUsd: formatCents2(state.pricing.unlimitedPriceUsdCents),
          exchangeRate: formatRate4(state.pricing.usdEgpRateTenThousandths),
          amountEgp: formatDecimal(priceMillis, 2),
          startsAt,
          endsAt,
          createdAt: new Date().toISOString(),
        });
        send(response, 204);
        return true;
      }
      case 'GET /v1/referral': {
        send(response, 200, {
          code: merchant.referralCode,
          url: `${webOrigin}/signup?ref=${merchant.referralCode}`,
        });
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
