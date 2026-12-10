import { describe, it, expect } from 'vitest';
import { matchScore, whatsappLink } from '../lib/matchScore.js';
import { haversineKm, locate } from '../lib/geo.js';

const now = new Date('2026-12-10T00:00:00Z');
const at = (city, area) => { const [lat, lng] = locate(city, area); return { lat, lng, city, area }; };
const request = { blood_group: 'A+', urgency: 'Normal', units: 1, hospital: 'Services', contact: '03211234567', ...at('Lahore', 'Gulberg') };

describe('geo', () => {
  it('Lahore to Islamabad is about 270 km', () => {
    const km = haversineKm(locate('Lahore'), locate('Islamabad'));
    expect(km).toBeGreaterThan(250); expect(km).toBeLessThan(290);
  });
  it('same point is 0 km', () => expect(haversineKm([31.5, 74.3], [31.5, 74.3])).toBe(0));
  it('unknown area falls back to city centre, unknown city to null', () => {
    expect(locate('Lahore', 'Nowhere')).toEqual(locate('Lahore'));
    expect(locate('Atlantis')).toBeNull();
  });
});

describe('smart match score', () => {
  it('returns null for incompatible donors', () => expect(matchScore({ blood_group: 'B+', ...at('Lahore', 'Gulberg') }, request, now)).toBeNull());
  it('exact match nearby, never donated scores 90 (40+30+20)', () => {
    const m = matchScore({ blood_group: 'A+', last_donation_date: null, ...at('Lahore', 'Gulberg') }, request, now);
    expect(m.score).toBe(90); expect(m.exact).toBe(true); expect(m.km).toBe(0);
  });
  it('exact beats compatible, all else equal', () => {
    const a = matchScore({ blood_group: 'A+', ...at('Lahore', 'DHA') }, request, now);
    const o = matchScore({ blood_group: 'O-', ...at('Lahore', 'DHA') }, request, now);
    expect(a.score).toBeGreaterThan(o.score);
  });
  it('closer donor scores higher', () => {
    const near = matchScore({ blood_group: 'A+', ...at('Lahore', 'Shadman') }, request, now);
    const far = matchScore({ blood_group: 'A+', ...at('Lahore', 'Bahria Town') }, request, now);
    expect(near.score).toBeGreaterThan(far.score);
  });
  it('critical urgency adds 10 and a reason', () => {
    const d = { blood_group: 'A+', ...at('Lahore', 'DHA'), last_donation_date: '2026-06-01' };
    const n = matchScore(d, request, now);
    const c = matchScore(d, { ...request, urgency: 'Critical' }, now);
    expect(c.score - n.score).toBe(10);
    expect(c.reasons.at(-1)).toMatch(/Critical/);
  });
  it('score never exceeds 100', () => {
    const m = matchScore({ blood_group: 'A+', ...at('Lahore', 'Gulberg') }, { ...request, urgency: 'Critical' }, now);
    expect(m.score).toBe(100);
  });
});

describe('whatsapp link', () => {
  it('converts local number to international and prefills the message', () => {
    const url = whatsappLink('0300-1234567', { ...request, urgency: 'Critical', units: 2 });
    expect(url.startsWith('https://wa.me/923001234567?text=')).toBe(true);
    expect(decodeURIComponent(url)).toContain('2 unit(s) of A+ blood needed at Services');
  });
});
