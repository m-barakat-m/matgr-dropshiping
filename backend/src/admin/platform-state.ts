import { createCipheriv, createHash, randomBytes, randomUUID } from 'node:crypto';

export interface MerchantAccount {
  id: string;
  userId: string;
  name: string;
  email: string;
  isActive: boolean;
  referralCode: string;
  referredBy: string | null;
  createdAt: string;
}

export interface WalletTransaction {
  id: string;
  type: 'topup' | 'order_fee' | 'subscription' | 'referral' | 'theme' | 'theme_sale';
  amount: string;
  balanceAfter: string;
  referenceType: string;
  referenceId: string;
  createdAt: string;
}

export interface WalletTopupRequest {
  id: string;
  merchantId: string;
  merchant: string;
  method: string;
  amount: string;
  senderName: string;
  senderPhone: string;
  receiptImageUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface WalletState {
  merchantId: string;
  balanceMillis: number;
  creditLimitMillis: number;
  limitOverride: boolean;
  tierMonth: string | null;
  currency: string;
  updatedAt: string;
  receipts: Set<string>;
  transactions: WalletTransaction[];
  topups: WalletTopupRequest[];
}

export interface PricingState {
  freeOrdersPerMonth: number;
  extraOrderPriceMillis: number;
  defaultCreditLimitMillis: number;
  unlimitedPriceUsdCents: number;
  usdEgpRateTenThousandths: number;
  referralPercentHundredths: number;
  themeAuthorPercentHundredths: number;
  updatedAt: string;
}

export interface CreditTier {
  id: string;
  minTopupMillis: number;
  creditLimitMillis: number | null;
  updatedAt: string;
}

export interface AuditEntry {
  id: string;
  storeId: string | null;
  createdAt: string;
  actorType: 'user' | 'platform_admin' | 'system';
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  metadata: Record<string, unknown>;
  ip?: string;
}

export interface NotificationRecord {
  id: string;
  storeId: string;
  userId: string | null;
  type: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export interface ThemeDefinition {
  tokens: {
    light: Record<string, string>;
    dark: Record<string, string>;
  };
  layout: {
    nav: 'centered' | 'sidebar' | 'pill';
    hero: 'editorial' | 'bento' | 'split';
    card: 'portrait' | 'dense' | 'soft';
  };
}

export interface MarketplaceTheme {
  id: string;
  slug: string;
  version: string;
  ownerMerchantId: string | null;
  ownerName: string | null;
  status: 'pending' | 'approved' | 'rejected';
  priceMillis: number;
  isActive: boolean;
  definition: ThemeDefinition;
  rejectionReason: string | null;
  createdAt: string;
}

export interface ThemePurchase {
  id: string;
  merchantId: string;
  themeId: string;
  amountMillis: number;
  authorShareMillis: number;
  createdAt: string;
}

export interface CarrierRecord {
  key: string;
  name: string;
  isActive: boolean;
}

export interface ExternalPlatformRecord {
  key: string;
  name: string;
  kind: 'affiliate' | 'dropshipping';
  isActive: boolean;
}

export interface StoreAdIntegration {
  storeId: string;
  provider: 'meta' | 'tiktok';
  pixelId: string;
  accessTokenSealed: string | null;
  isActive: boolean;
  updatedAt: string;
}

export interface StoreApiKeyRecord {
  id: string;
  storeId: string;
  name: string;
  keyHash: string;
  keyPrefix: string;
  scopes: string[];
  createdAt: string;
  revokedAt: string | null;
}

export interface SubscriptionRecord {
  id: string;
  merchantId: string;
  merchantName: string;
  planKey: string;
  priceUsd: string;
  exchangeRate: string;
  amountEgp: string;
  startsAt: string;
  endsAt: string;
  createdAt: string;
}

const DEFAULT_TIER_TOPUPS = [100, 201, 301, 501, 701];
const DEFAULT_CARRIERS: readonly [string, string][] = [
  ['bosta', 'Bosta'],
  ['jt', 'J&T Express'],
  ['qp', 'QP'],
  ['aramex', 'Aramex'],
  ['dhl', 'DHL'],
];
const DEFAULT_PLATFORMS: readonly [string, string, 'affiliate' | 'dropshipping'][] = [
  ['taager', 'Taager', 'affiliate'],
  ['angzny', 'Angzny', 'affiliate'],
  ['vendoor', 'Vendoor', 'affiliate'],
];
const PLATFORM_THEME_SLUGS = ['theme-1', 'theme-2', 'atelier', 'volt', 'bloom'] as const;

const EMPTY_DEFINITION: ThemeDefinition = {
  tokens: {
    light: { bg: '#ffffff', surface: '#f8fafc', text: '#0f172a', 'text-muted': '#475569', primary: '#0f766e', 'on-primary': '#ffffff', border: '#e2e8f0' },
    dark: { bg: '#0f172a', surface: '#1e293b', text: '#f8fafc', 'text-muted': '#94a3b8', primary: '#14b8a6', 'on-primary': '#0f172a', border: '#334155' },
  },
  layout: { nav: 'centered', hero: 'editorial', card: 'soft' },
};

export const formatDecimal = (millis: number, places = 2): string => {
  const negative = millis < 0;
  const abs = Math.abs(Math.trunc(millis));
  const whole = Math.floor(abs / 1000);
  const frac = String(abs % 1000).padStart(3, '0').slice(0, places);
  return `${negative ? '-' : ''}${whole}.${frac}`;
};

export const formatRate4 = (tenThousandths: number): string => {
  const whole = Math.floor(tenThousandths / 10_000);
  const frac = String(tenThousandths % 10_000).padStart(4, '0');
  return `${whole}.${frac}`;
};

export const formatPercent2 = (hundredths: number): string => (hundredths / 100).toFixed(2);

export const formatCents2 = (cents: number): string => (cents / 100).toFixed(2);

/** تحويل قيمة عشرية نصية أو رقمية إلى Milliemes (3 منازل) */
export function parseMillis(value: unknown, maxPlaces = 2): number | null {
  const raw = typeof value === 'number'
    ? (Number.isFinite(value) ? String(value) : '')
    : (typeof value === 'string' ? value.trim() : '');
  if (!raw) return null;
  const pattern = maxPlaces === 3 ? /^\d{1,9}(\.\d{1,3})?$/ : /^\d{1,9}(\.\d{1,2})?$/;
  if (!pattern.test(raw)) return null;
  const [whole = '0', frac = ''] = raw.split('.');
  const padded = frac.padEnd(3, '0').slice(0, 3);
  const millis = Number(whole) * 1000 + Number(padded);
  return Number.isSafeInteger(millis) ? millis : null;
}

export function createPlatformState(encryptionKey: Buffer) {
  const merchants = new Map<string, MerchantAccount>();
  const merchantByUser = new Map<string, string>();
  const wallets = new Map<string, WalletState>();
  const auditLogs: AuditEntry[] = [];
  const notifications: NotificationRecord[] = [];
  const subscriptions: SubscriptionRecord[] = [];
  const purchases: ThemePurchase[] = [];
  const carriers = new Map<string, CarrierRecord>(
    DEFAULT_CARRIERS.map(([key, name]) => [key, { key, name, isActive: true }]),
  );
  const externalPlatforms = new Map<string, ExternalPlatformRecord>(
    DEFAULT_PLATFORMS.map(([key, name, kind]) => [key, { key, name, kind, isActive: true }]),
  );
  const adIntegrations = new Map<string, StoreAdIntegration>();
  const apiKeys = new Map<string, StoreApiKeyRecord>();
  let unlockHandler: ((merchantId: string, extraPriceMillis: number) => number) | null = null;

  const pricing: PricingState = {
    freeOrdersPerMonth: 100,
    extraOrderPriceMillis: 1_000,
    defaultCreditLimitMillis: 100_000,
    unlimitedPriceUsdCents: 4_000,
    usdEgpRateTenThousandths: 500_000,
    referralPercentHundredths: 2_000,
    themeAuthorPercentHundredths: 5_000,
    updatedAt: new Date().toISOString(),
  };

  const creditTiers: CreditTier[] = DEFAULT_TIER_TOPUPS.map((amount) => ({
    id: randomUUID(),
    minTopupMillis: amount * 1000,
    creditLimitMillis: null,
    updatedAt: pricing.updatedAt,
  }));

  const themes: MarketplaceTheme[] = PLATFORM_THEME_SLUGS.map((slug, index) => ({
    id: randomUUID(),
    slug,
    version: '1.0.0',
    ownerMerchantId: null,
    ownerName: null,
    status: 'approved',
    priceMillis: 0,
    isActive: true,
    definition: EMPTY_DEFINITION,
    rejectionReason: null,
    createdAt: new Date(Date.now() - (PLATFORM_THEME_SLUGS.length - index) * 86_400_000).toISOString(),
  }));

  function sealSecret(plain: string): string {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', encryptionKey, iv);
    const encrypted = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString('base64');
  }

  function ensureMerchant(userId: string, name: string, email: string, isDemo = false): MerchantAccount {
    const existingId = merchantByUser.get(userId);
    if (existingId) {
      const existing = merchants.get(existingId)!;
      existing.name = name;
      existing.email = email;
      return existing;
    }
    const account: MerchantAccount = {
      id: randomUUID(),
      userId,
      name,
      email,
      isActive: true,
      referralCode: randomBytes(5).toString('hex').toUpperCase(),
      referredBy: null,
      createdAt: new Date().toISOString(),
    };
    merchants.set(account.id, account);
    merchantByUser.set(userId, account.id);
    ensureWallet(account.id, isDemo);
    return account;
  }

  function ensureWallet(merchantId: string, isDemo = false): WalletState {
    const existing = wallets.get(merchantId);
    if (existing) return existing;
    const now = new Date().toISOString();
    const balanceMillis = isDemo ? 200_000 : 0;
    const wallet: WalletState = {
      merchantId,
      balanceMillis,
      creditLimitMillis: pricing.defaultCreditLimitMillis,
      limitOverride: false,
      tierMonth: null,
      currency: 'EGP',
      updatedAt: now,
      receipts: new Set<string>(),
      transactions: isDemo
        ? [{ id: 'sample', type: 'topup', amount: '200.00', balanceAfter: '200.00', referenceType: 'topup', referenceId: 'sample', createdAt: '2026-12-01T10:00:00.000Z' }]
        : [],
      topups: [],
    };
    wallets.set(merchantId, wallet);
    return wallet;
  }

  const walletOfUser = (userId: string, name?: string, email?: string, isDemo = false): WalletState => {
    const merchant = name && email ? ensureMerchant(userId, name, email, isDemo) : merchants.get(merchantByUser.get(userId) ?? '');
    if (!merchant) return ensureWallet(userId, isDemo);
    return ensureWallet(merchant.id, isDemo);
  };

  const merchantOfUser = (userId: string): MerchantAccount | undefined => {
    const id = merchantByUser.get(userId);
    return id ? merchants.get(id) : undefined;
  };

  function unlimitedPriceMillis(): number {
    const usd = pricing.unlimitedPriceUsdCents / 100;
    const rate = pricing.usdEgpRateTenThousandths / 10_000;
    return Math.round(usd * rate * 1000);
  }

  function computeTierLimitMillis(merchantId: string, now = new Date()): number {
    const wallet = ensureWallet(merchantId);
    const cairoParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit' }).formatToParts(now);
    const year = Number(cairoParts.find((p) => p.type === 'year')?.value ?? 2026);
    const month = Number(cairoParts.find((p) => p.type === 'month')?.value ?? 1);
    const prevYear = month === 1 ? year - 1 : year;
    const prevMonth = month === 1 ? 12 : month - 1;
    const prevPrefix = `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
    const approvedTotal = wallet.topups
      .filter((t) => t.status === 'approved' && t.reviewedAt && t.reviewedAt.startsWith(prevPrefix))
      .reduce((sum, t) => sum + (parseMillis(t.amount, 3) ?? 0), 0);
    const sorted = [...creditTiers].sort((a, b) => b.minTopupMillis - a.minTopupMillis);
    const matched = sorted.find((tier) => tier.minTopupMillis <= approvedTotal && tier.creditLimitMillis !== null);
    return matched?.creditLimitMillis ?? pricing.defaultCreditLimitMillis;
  }

  function recordAudit(entry: {
    storeId?: string | null;
    actorType: AuditEntry['actorType'];
    actorId: string;
    actorName: string;
    action: string;
    target: string;
    metadata?: Record<string, unknown>;
    ip?: string;
  }): AuditEntry {
    const record: AuditEntry = {
      id: randomUUID(),
      storeId: entry.storeId ?? null,
      createdAt: new Date().toISOString(),
      actorType: entry.actorType,
      actorId: entry.actorId,
      actorName: entry.actorName,
      action: entry.action,
      target: entry.target,
      metadata: entry.metadata ?? {},
      ...(entry.ip ? { ip: entry.ip } : {}),
    };
    auditLogs.push(record);
    return record;
  }

  function pushNotification(entry: {
    storeId: string;
    userId?: string | null;
    type: string;
    payload?: Record<string, unknown>;
  }): NotificationRecord {
    const record: NotificationRecord = {
      id: randomUUID(),
      storeId: entry.storeId,
      userId: entry.userId ?? null,
      type: entry.type,
      payload: entry.payload ?? {},
      readAt: null,
      createdAt: new Date().toISOString(),
    };
    notifications.push(record);
    return record;
  }

  function activeSubscriptionOf(merchantId: string, now = Date.now()): SubscriptionRecord | null {
    for (let i = subscriptions.length - 1; i >= 0; i--) {
      const sub = subscriptions[i]!;
      if (sub.merchantId === merchantId && Date.parse(sub.startsAt) <= now && Date.parse(sub.endsAt) > now) {
        return sub;
      }
    }
    return null;
  }

  function unlockMerchantOrders(merchantId: string): number {
    if (!unlockHandler) return 0;
    const wallet = ensureWallet(merchantId);
    const unlocked = unlockHandler(merchantId, pricing.extraOrderPriceMillis);
    if (unlocked > 0) wallet.updatedAt = new Date().toISOString();
    return unlocked;
  }

  function debitOrderFee(merchantId: string, amountMillis: number, orderId: string): boolean {
    const wallet = ensureWallet(merchantId);
    if (wallet.balanceMillis - amountMillis < -wallet.creditLimitMillis) return false;
    wallet.balanceMillis -= amountMillis;
    wallet.updatedAt = new Date().toISOString();
    wallet.transactions.push({
      id: randomUUID(),
      type: 'order_fee',
      amount: formatDecimal(amountMillis, 2),
      balanceAfter: formatDecimal(wallet.balanceMillis, 2),
      referenceType: 'order',
      referenceId: orderId,
      createdAt: wallet.updatedAt,
    });
    return true;
  }

  function hashApiKey(rawKey: string): string {
    return createHash('sha256').update(rawKey).digest('hex');
  }

  return {
    merchants,
    wallets,
    auditLogs,
    notifications,
    subscriptions,
    purchases,
    carriers,
    externalPlatforms,
    adIntegrations,
    apiKeys,
    pricing,
    creditTiers,
    themes,
    setUnlockHandler: (fn: (merchantId: string, extraPriceMillis: number) => number) => { unlockHandler = fn; },
    ensureMerchant,
    ensureWallet,
    walletOfUser,
    merchantOfUser,
    unlimitedPriceMillis,
    computeTierLimitMillis,
    recordAudit,
    pushNotification,
    activeSubscriptionOf,
    unlockMerchantOrders,
    debitOrderFee,
    sealSecret,
    hashApiKey,
  };
}

export type PlatformState = ReturnType<typeof createPlatformState>;
