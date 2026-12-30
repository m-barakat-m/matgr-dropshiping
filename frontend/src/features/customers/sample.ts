import type { StoreCustomer } from "./model";

/** بيانات تجريبية لوضع المعاينة دون خادم، بنفس عملاء عينة الطلبات */
export const customers: StoreCustomer[] = [
  {
    id: "c1", name: "Ahmed Ali", phone: "01000000001", currency: "EGP",
    ordersCount: 6, totalSpent: "4250.00", lastOrderAt: "2026-12-23T10:00:00Z",
    history: { confirmed: 6, unconfirmed: 0, received: 5, refused: 0 },
  },
  {
    id: "c2", name: "Mona Samir", phone: "01000000002", currency: "EGP",
    ordersCount: 5, totalSpent: "3120.00", lastOrderAt: "2026-12-22T10:00:00Z",
    history: { confirmed: 4, unconfirmed: 1, received: 3, refused: 1 },
  },
  {
    id: "c3", name: "Youssef Adel", phone: "01000000003", currency: "EGP",
    ordersCount: 1, totalSpent: "430.00", lastOrderAt: "2026-12-20T10:00:00Z",
    history: { confirmed: 1, unconfirmed: 0, received: 1, refused: 0 },
  },
  {
    id: "c4", name: "Sara Nabil", phone: "01000000004", currency: "EGP",
    ordersCount: 5, totalSpent: "2480.00", lastOrderAt: "2026-12-18T10:00:00Z",
    history: { confirmed: 3, unconfirmed: 2, received: 1, refused: 2 },
  },
  {
    id: "c5", name: "Omar Fathy", phone: "01000000005", currency: "EGP",
    ordersCount: 4, totalSpent: "820.00", lastOrderAt: "2026-12-15T10:00:00Z",
    history: { confirmed: 1, unconfirmed: 3, received: 1, refused: 0 },
  },
];
