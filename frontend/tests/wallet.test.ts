import { describe, expect, it } from "vitest";
import { invalidTopup, type TopupDraft } from "@/features/wallet/model";

const draft: TopupDraft = { method: "instapay", amount: "50.25", senderName: "Ali", senderPhone: "01000000001" };

describe("wallet top-up", () => {
  it("accepts a complete draft", () => expect(invalidTopup(draft)).toEqual([]));

  it("reports every invalid field", () => {
    expect(invalidTopup({ ...draft, amount: "0", senderName: " a ", senderPhone: "123" }))
      .toEqual(["amount", "senderName", "senderPhone"]);
    expect(invalidTopup({ ...draft, amount: "1.555" })).toEqual(["amount"]);
  });
});
