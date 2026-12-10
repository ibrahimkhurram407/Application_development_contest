import { describe, it, expect } from 'vitest';
import { isEligible, daysUntilEligible, badgesFor, livesSaved, daysSince } from '../lib/eligibility.js';

const now = new Date('2026-12-10T12:00:00Z');
const ago = (n) => new Date(now.getTime() - n * 86400000).toISOString().slice(0, 10);

describe('eligibility', () => {
  it('never donated -> eligible', () => expect(isEligible({ available: 1, last_donation_date: null }, now)).toBe(true));
  it('89 days ago -> not eligible, 1 day left', () => {
    expect(isEligible({ available: 1, last_donation_date: ago(89) }, now)).toBe(false);
    expect(daysUntilEligible(ago(89), now)).toBe(1);
  });
  it('exactly 90 days ago -> eligible', () => expect(isEligible({ available: 1, last_donation_date: ago(90) }, now)).toBe(true));
  it('unavailable donor is never eligible', () => expect(isEligible({ available: 0, last_donation_date: null }, now)).toBe(false));
  it('countdown from a recent donation', () => expect(daysUntilEligible(ago(30), now)).toBe(60));
  it('daysSince handles null', () => expect(daysSince(null, now)).toBeNull());
  it('badges by donation count', () => {
    expect(badgesFor(0)).toHaveLength(0);
    expect(badgesFor(5).map((b) => b.id)).toEqual(['first', 'hero']);
    expect(badgesFor(12).map((b) => b.id)).toEqual(['first', 'hero', 'legend']);
  });
  it('lives saved = units x 3', () => { expect(livesSaved(4)).toBe(12); expect(livesSaved(-1)).toBe(0); });
});
