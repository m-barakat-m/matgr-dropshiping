import type { CustomerHistory } from "@/features/orders/reliability";

/** عملاء المتجر: تجميع طلبات نفس الهاتف داخل المتجر نفسه. العقد مقترح على علاء في ALAA.md */
export interface StoreCustomer {
  id: string;
  name: string;
  phone: string;
  currency: string;
  ordersCount: number;
  /** نص عشري مثل "150.00"، يستثني الملغي والمرتجع والمسترد */
  totalSpent: string;
  lastOrderAt: string;
  /** هنا يشمل كل طلبات العميل، فلا يوجد طلب حالي يُستثنى كما في الطلبات */
  history: CustomerHistory;
}
