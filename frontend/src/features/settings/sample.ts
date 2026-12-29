import type { User } from "@/lib/api";
import type { StoreInfo } from "./api";

export const sampleStore: StoreInfo = { name: "متجر الأناقة", subdomain: "demo", defaultLocale: "ar", currency: "EGP" };
export const sampleUser: User = { id: "u1", name: "أحمد محمد", email: "demo@matgr.test", locale: "ar" };
