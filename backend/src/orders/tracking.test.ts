import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, trackingSteps } from './tracking.ts';

const states = (steps: ReturnType<typeof trackingSteps>) => steps.map((s) => s.state);

test('phone formats match', () => {
  for (const input of ['01000000001', '+20 100 000 0001', '00201000000001', '٠١٠٠٠٠٠٠٠٠١']) {
    assert.equal(normalizePhone(input), '+201000000001', input);
  }
});

test('bar extends to the current status', () => {
  assert.deepEqual(states(trackingSteps('shipped', {})), ['done', 'done', 'done', 'current', 'upcoming']);
  assert.deepEqual(states(trackingSteps('cancelled', { pending: 'x', confirmed: 'y' })),
    ['done', 'done', 'upcoming', 'upcoming', 'upcoming']);
});
