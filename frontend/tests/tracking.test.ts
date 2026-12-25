import { describe, expect, it } from "vitest";
import { isFilled, isStopped, orderNumber } from "@/features/tracking/model";
import { sampleTracking } from "@/features/tracking/sample";

describe("order tracking", () => {
  it("accepts Arabic digits and rejects anything else", () => {
    expect(orderNumber(" #١٠٦٣ ")).toBe(1063);
    for (const value of ["", "0", "-1", "1.5", "abc"]) expect(orderNumber(value), value).toBeNull();
  });

  it("fills the line only up to the current step", () => {
    const { steps } = sampleTracking;
    expect(steps.map((_, index) => isFilled(steps, index))).toEqual([true, true, true, false, false]);
  });

  it("treats cancelled, returned and refunded as off the path", () => {
    expect(["cancelled", "returned", "refunded", "shipped"].map((status) => isStopped(status as never))).toEqual([true, true, true, false]);
  });
});
