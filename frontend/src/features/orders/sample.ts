import type { Order, OrderDetails, OrderStatus } from "./model";

/** بيانات تجريبية لوضع المعاينة دون خادم */
const order = (number: number, day: string, total: number, status: OrderStatus, customer: Order["customer"]): Order => ({
  id: `o${number}`, number, status, isLocked: customer === null, total: total.toFixed(2), currency: "EGP",
  createdAt: `${day}T10:00:00Z`, customer,
});
const customer = (name: string, phone: string, confirmed: number, unconfirmed: number, received: number, refused: number) =>
  ({ name, phone, history: { confirmed, unconfirmed, received, refused } });

export const orders: Order[] = [
  order(1065, "2026-12-24", 620, "pending", null),
  order(1064, "2026-12-23", 850, "pending", customer("Ahmed Ali", "01000000001", 6, 0, 5, 0)),
  order(1063, "2026-12-22", 1240, "shipped", customer("Mona Samir", "01000000002", 4, 1, 3, 1)),
  order(1062, "2026-12-20", 430, "delivered", customer("Youssef Adel", "01000000003", 0, 0, 0, 0)),
  order(1061, "2026-12-18", 990, "returned", customer("Sara Nabil", "01000000004", 3, 2, 1, 2)),
  order(1060, "2026-12-15", 275, "cancelled", customer("Omar Fathy", "01000000005", 1, 3, 1, 0)),
];

/** تفاصيل طلب تجريبي لوضع المعاينة، و undefined لمعرف غير موجود */
export function sampleDetails(id: string): OrderDetails | undefined {
  const found = orders.find((item) => item.id === id);
  if (!found) return undefined;
  const unit = (Number(found.total) / 2).toFixed(2);
  return {
    ...found,
    items: [{ productId: "p1", variantId: "v1", name: { ar: "قميص قطن | أزرق، L", en: "Cotton shirt | Blue, L" }, quantity: 2, unitPrice: unit }],
    shippingAddress: found.isLocked ? null : { country: "مصر", governorate: "الجيزة", city: "الدقي", street: "12 شارع التحرير" },
  };
}
