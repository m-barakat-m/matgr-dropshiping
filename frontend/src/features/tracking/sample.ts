import type { Tracking } from "./api";

/** لوضع المعاينة دون خادم */
export const sampleTracking: Tracking = {
  number: 1063,
  status: "shipped",
  total: "1240.00",
  currency: "EGP",
  createdAt: "2026-12-22T10:00:00Z",
  updatedAt: "2026-12-24T14:30:00Z",
  steps: [
    { status: "pending", at: "2026-12-22T10:00:00Z", state: "done" },
    { status: "confirmed", at: "2026-12-22T13:15:00Z", state: "done" },
    { status: "processing", at: "2026-12-23T09:00:00Z", state: "done" },
    { status: "shipped", at: "2026-12-24T14:30:00Z", state: "current" },
    { status: "delivered", at: null, state: "upcoming" },
  ],
};
