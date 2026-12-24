/** بيانات تجريبية للتصميم إلى أن تتوفر عقود الإحصائيات والطلبات */
export const store = { name: "Nile Shop", currency: "EGP", ordersUsed: 64, ordersFree: 100 };

export const stats = [
  { key: "sales", value: 48250, money: true, trend: 0.12 },
  { key: "orders", value: 64, money: false, trend: 0.08 },
  { key: "products", value: 37, money: false },
  { key: "wallet", value: 350, money: true },
] as const;

export const sales = {
  week: [4200, 6100, 5300, 7900, 6800, 9400, 8550],
  month: [9800, 11200, 13500, 13750],
};
