import { sampleTracking } from "@/features/tracking/sample";
import type { CustomerOrder } from "./api";

/** لوضع المعاينة دون خادم */
export const sampleOrders: CustomerOrder[] = [{ ...sampleTracking, id: "sample" }];
