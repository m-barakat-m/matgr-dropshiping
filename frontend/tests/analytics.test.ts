import { cairoNow, fromResponse } from "@/features/analytics/report";
import { describe, expect, it } from "vitest";
import { change, previousRange, series, split, sum, type HourSource } from "@/features/analytics/model";
import { niceTicks } from "@/widgets/charts/scale";

const one: HourSource = () => ({ orders: 1, sales: 100, delivered: 1, returned: 0 });
const now = new Date("2026-12-28T18:00:00Z");

describe("analytics periods", () => {
  it("builds one bucket per hour, day or month up to now", () => {
    expect(series(one, "today", now)).toHaveLength(18);
    expect(series(one, "week", now).map((b) => b.orders)).toEqual([24, 24, 24, 24, 24, 24, 18]);
    expect(series(one, "month", now)).toHaveLength(30);
    expect(series(one, "year", now)[0]?.start.toISOString()).toBe("2026-01-01T00:00:00.000Z");
  });

  it("compares with an equally long previous span", () => {
    for (const period of ["today", "week", "month", "year"] as const) {
      const range = previousRange(period, now);
      const current = series(one, period, now).reduce((total, bucket) => total + bucket.orders, 0);
      expect(sum(one, range.from, range.to).orders).toBe(current);
    }
    expect(previousRange("week", now).from.toISOString()).toBe("2026-12-15T00:00:00.000Z");
  });

  it("has no change without a base, and splits counts exactly", () => {
    expect(change(5, 0)).toBeUndefined();
    expect(change(150, 100)).toBe(0.5);
    expect(split(10, [1, 1, 1])).toEqual([4, 3, 3]);
  });

  it("picks clean axis ticks", () => {
    expect(niceTicks(9400)).toEqual([0, 2500, 5000, 7500, 10000]);
    expect(niceTicks(0)).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("server report", () => {
  const bucket = (start: string, orders: number) => ({ start, orders, sales: orders * 10, delivered: 0, returned: 0 });
  const hours = (day: string) => Array.from({ length: 24 }, (_, h) => bucket(`${day} ${String(h).padStart(2, "0")}`, 1));

  it("compares today only with the same hours of yesterday", () => {
    const report = fromResponse({
      current: hours("2026-12-29"), previous: hours("2026-12-28"), statuses: [], products: [], governorates: [],
      paymentMethods: [], customers: { new: 1, returning: 0 },
    }, "today", cairoNow(new Date("2026-12-29T01:10:00Z")));
    expect([report.buckets.length, report.now.orders, report.before.orders]).toEqual([4, 4, 4]);
    expect(report.range.from.toISOString()).toBe("2026-12-28T00:00:00.000Z");
  });
});
