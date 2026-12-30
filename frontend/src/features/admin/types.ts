import type { User } from "@/lib/api";

/** أدوار منصة الإدارة المعتمدة في docs/04-auth-rbac.md */
export type AdminRole = "super_admin" | "admin" | "support" | "billing_admin" | "board";

export interface AdminUser extends User {
  role: AdminRole;
  kind: "admin";
}

export interface AdminMe {
  user: AdminUser;
  role: AdminRole;
  permissions: string[];
}

export interface AdminSession extends AdminMe {
  accessToken: string;
  expiresIn: number;
}

export interface AdminMerchant {
  id: string;
  userId: string;
  name: string;
  email: string;
  stores: number;
  balance: string;
  creditLimit: string;
  availableCredit: string;
  limitOverride: boolean;
  isActive: boolean;
  planKey: string;
  subscriptionEndsAt: string | null;
  createdAt: string;
}

export interface AdminStore {
  id: string;
  name: string;
  subdomain: string;
  merchantId: string;
  ownerUserId: string;
  merchant: string;
  status: "active" | "suspended";
  currency: string;
  defaultLocale: string;
  createdAt: string;
}

export type TopupStatus = "pending" | "approved" | "rejected";

export interface AdminTopup {
  id: string;
  merchantId: string;
  merchant: string;
  method: string;
  amount: string;
  senderName: string;
  senderPhone: string;
  receiptImageUrl: string;
  status: TopupStatus;
  rejectionReason: string | null;
  reviewedBy: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface AdminPricing {
  freeOrdersPerMonth: string;
  extraOrderPrice: string;
  defaultCreditLimit: string;
  unlimitedPriceUsd: string;
  usdEgpRate: string;
  referralPercent: string;
  themeAuthorPercent: string;
  unlimitedPriceEgp: string;
  updatedAt: string;
}

export interface AdminCreditTier {
  id: string;
  minTopup: string;
  creditLimit: string | null;
  updatedAt: string;
}

export interface AdminAuditEntry {
  id: string;
  storeId: string | null;
  createdAt: string;
  actorType: "user" | "customer" | "platform_admin" | "system";
  actorId: string;
  actorName: string;
  action: string;
  target: string;
  metadata: Record<string, unknown>;
  ip?: string;
}

export interface AdminOrder {
  id: string;
  storeId: string;
  storeName: string;
  storeSubdomain: string;
  number: string;
  status: string;
  isLocked: boolean;
  total: string;
  currency: string;
  itemsCount: number;
  createdAt: string;
  customer: { name: string; phone: string } | null;
}

export interface AdminStatBucket {
  start: string;
  orders: number;
  sales: number;
  delivered: number;
  returned: number;
}

export interface AdminTopStore {
  storeId: string;
  name: string;
  subdomain: string;
  orders: number;
  sales: number;
}

export interface AdminStats {
  period: string;
  merchantsCount: number;
  storesCount: number;
  activeStoresCount: number;
  suspendedStoresCount: number;
  ordersCount: number;
  lockedOrdersCount: number;
  sales: number;
  deliveryRate: number | null;
  pendingTopupsCount: number;
  pendingTopupsAmount: string;
  activeSubscriptionsCount: number;
  current: AdminStatBucket[];
  previous: AdminStatBucket[];
  statuses: { status: string; count: number }[];
  topStores: AdminTopStore[];
}

export interface AdminNotification {
  id: string;
  storeId: string;
  /** اختياري حتى يعيده الخادم، لعرض الاسم لمن لا يملك قراءة المتاجر */
  storeName?: string;
  userId: string | null;
  type: string;
  payload: Record<string, unknown>;
  readAt: string | null;
  createdAt: string;
}

export type ThemeStatus = "pending" | "approved" | "rejected";

export interface AdminTheme {
  id: string;
  slug: string;
  version: string;
  ownerMerchantId: string | null;
  ownerName: string | null;
  status: ThemeStatus;
  priceEgp: string;
  isActive: boolean;
  definition: {
    tokens: { light: Record<string, string>; dark: Record<string, string> };
    layout: { nav: string; hero: string; card: string };
  };
  rejectionReason: string | null;
  purchasesCount: number;
  createdAt: string;
}

export interface AdminPlan {
  key: string;
  priceUsd: string;
  priceEgp: string;
  isActive: boolean;
}

export interface AdminSubscription {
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

export interface AdminCarrier {
  key: string;
  name: string;
  isActive: boolean;
}

export interface AdminPlatform {
  key: string;
  name: string;
  kind: "affiliate" | "dropshipping";
  isActive: boolean;
}
