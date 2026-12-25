import type { Account } from "./api";

export const sampleAccount: Account = {
  plans: [
    { key: "free", priceUsd: "0", priceEgp: "0" },
    { key: "unlimited", priceUsd: "40", priceEgp: "2000" },
  ],
  subscription: null,
};
