import { describe, it, expect } from 'vitest';
import { canTransition, assertTransition } from '../lib/status.js';

describe('request status flow', () => {
  it.each([
    ['Open', 'Donor Found', true], ['Open', 'Fulfilled', true], ['Open', 'Cancelled', true],
    ['Donor Found', 'Fulfilled', true], ['Donor Found', 'Cancelled', true], ['Donor Found', 'Open', true],
    ['Fulfilled', 'Open', false], ['Fulfilled', 'Cancelled', false], ['Cancelled', 'Open', false],
    ['Cancelled', 'Fulfilled', false], ['Open', 'Open', false],
  ])('%s -> %s allowed=%s', (from, to, ok) => expect(canTransition(from, to)).toBe(ok));

  it('throws 400 for forbidden or unknown status', () => {
    expect(() => assertTransition('Fulfilled', 'Open')).toThrow(/Cannot change/);
    try { assertTransition('Open', 'Done'); } catch (e) { expect(e.status).toBe(400); }
  });
});
