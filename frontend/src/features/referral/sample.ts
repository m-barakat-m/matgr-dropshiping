import type { Referral } from "./api";

export const sampleReferral: Referral = {
  code: "DEMO2026",
  url: "https://matgr.example/signup?ref=DEMO2026",
  commissions: [
    { amount: "8.00", createdAt: "2026-12-20T10:00:00Z", paidAt: null },
    { amount: "8.00", createdAt: "2026-11-18T10:00:00Z", paidAt: "2026-12-01T10:00:00Z" },
  ],
};
