import { OrderDetails } from "@/features/orders/OrderDetails";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.orders");

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetails orderId={id} />;
}
