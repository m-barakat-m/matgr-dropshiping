import type { Status } from './orders.ts';

const PATH: readonly Status[] = ['pending', 'confirmed', 'processing', 'shipped', 'delivered'];

export type StepState = 'done' | 'current' | 'upcoming';

/** يوحد رقم الهاتف: أرقام عربية، ومسافات، وصيغ مصر المحلية والدولية */
export function normalizePhone(input: string): string {
  const digits = input
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[^\d+]/g, '')
    .replace(/^00/, '+');
  return /^01\d{9}$/.test(digits) ? `+2${digits}` : digits;
}

/**
 * خطوات شريط التتبع. reached هي آخر خطوة وصلها الطلب على المسار،
 * وتلزم للحالات الخارجة عنه (ملغي، مرتجع، مسترد).
 */
export function trackingSteps(status: Status, times: Partial<Record<Status, string>>) {
  const onPath = PATH.indexOf(status);
  const reached = onPath >= 0 ? onPath : Math.max(0, ...PATH.map((s, i) => (times[s] ? i : 0)));
  return PATH.map((step, index) => ({
    status: step,
    at: times[step] ?? null,
    state: (index < reached || (index === reached && onPath < 0) ? 'done'
      : index === reached ? 'current' : 'upcoming') as StepState,
  }));
}
