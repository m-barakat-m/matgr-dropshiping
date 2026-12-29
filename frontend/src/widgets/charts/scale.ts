/** أعلى محور رأسي "نظيف" بأربع مسافات متساوية */
export function niceTicks(max: number, intervals = 4): number[] {
  if (max <= 0) return Array.from({ length: intervals + 1 }, (_, i) => i);
  const rough = max / intervals;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * power).find((value) => value >= rough) ?? 10 * power;
  return Array.from({ length: intervals + 1 }, (_, i) => i * step);
}
