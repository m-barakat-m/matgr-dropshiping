export const STATUSES = ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'returned', 'cancelled', 'refunded'] as const;
export type Status = (typeof STATUSES)[number];
export const CANCEL_REASONS = ['unreachable', 'customer_request', 'out_of_stock', 'other'] as const;
export const CANCEL_ACTORS = ['customer', 'merchant'] as const;

const NEXT: Record<Status, readonly Status[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['refunded'],
  returned: ['refunded'],
  cancelled: [],
  refunded: [],
};

export const canTransition = (from: Status, to: Status): boolean => NEXT[from].includes(to);

export interface OrderRecord {
  id: string;
  number: number;
  status: Status;
  isLocked: boolean;
  total: string;
  currency: string;
  createdAt: string;
  customerName: string;
  customerPhone: string;
  confirmed: boolean;
  shipped: boolean;
  delivered: boolean;
  returned: boolean;
  cancelledBy?: string;
  cancelReason?: string;
  updatedAt: string;
  /** وقت بلوغ كل حالة */
  times: Partial<Record<Status, string>>;
  customerId?: string;
  items?: { productId: string; variantId: string | null; name: Record<string, string>; quantity: number; unitPrice: string }[];
  shippingAddress?: { country: string; governorate: string; city: string; street: string; notes?: string };
  restoreStock?: () => void;
  releaseCoupon?: () => void;
}

/** مطابق لـ app.customer_history: الطلبات السابقة فقط لنفس العميل في نفس المتجر */
export function customerHistory(storeOrders: readonly OrderRecord[], current: OrderRecord) {
  const earlier = storeOrders.filter((o) => o.number < current.number && o.customerPhone === current.customerPhone);
  const count = (match: (o: OrderRecord) => boolean) => earlier.filter(match).length;
  return {
    confirmed: count((o) => o.confirmed),
    unconfirmed: count((o) => o.status === 'cancelled' && !o.shipped
      && (o.cancelledBy === 'customer' || o.cancelReason === 'unreachable')),
    received: count((o) => o.delivered),
    refused: count((o) => o.returned && !o.delivered),
  };
}
