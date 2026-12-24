import { ProductList } from "@/features/products/ProductList";
import { pageMetadata } from "@/i18n/server";

export const generateMetadata = () => pageMetadata("nav.products");

export default function Page() {
  return <ProductList />;
}
