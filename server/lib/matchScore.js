import { canDonate } from './bloodgroups.js';
import { daysSince } from './eligibility.js';
import { haversineKm } from './geo.js';

/**
 * Smart match score 0-100:
 *  compatibility 40 (exact 40, compatible 30), distance 30 (0km=30 -> 50km+=0),
 *  rest since last donation 20 (90d=10 -> 180d+/never=20), urgency boost 10 for Critical.
 */
export function matchScore(donor, request, now = new Date()) {
  if (!canDonate(donor.blood_group, request.blood_group)) return null;
  const exact = donor.blood_group === request.blood_group;
  const compat = exact ? 40 : 30;

  let km = null;
  let dist = 10;
  if (donor.lat != null && request.lat != null) {
    km = haversineKm([donor.lat, donor.lng], [request.lat, request.lng]);
    dist = Math.max(0, 30 * (1 - km / 50));
  }

  const since = daysSince(donor.last_donation_date, now);
  const rest = since === null ? 20 : Math.min(20, Math.max(0, 10 + ((since - 90) / 90) * 10));
  const urgency = request.urgency === 'Critical' ? 10 : request.urgency === 'High' ? 5 : 0;

  const score = Math.round(Math.min(100, compat + dist + rest + urgency));
  const reasons = [
    exact ? 'Exact blood group match' : `${donor.blood_group} can give to ${request.blood_group}`,
    km === null ? 'Distance unknown' : `${km.toFixed(1)} km away`,
    since === null ? 'Never donated before' : `Last donated ${formatAgo(since)}`,
  ];
  if (urgency) reasons.push(`${request.urgency} urgency boost`);
  return { score, km: km === null ? null : Number(km.toFixed(1)), exact, reasons, parts: { compat, dist: Math.round(dist), rest: Math.round(rest), urgency } };
}

function formatAgo(days) {
  if (days < 31) return `${days} days ago`;
  const m = Math.round(days / 30);
  return m < 12 ? `${m} months ago` : `${(days / 365).toFixed(1)} years ago`;
}

export function whatsappLink(phone, request) {
  const digits = String(phone).replace(/\D/g, '').replace(/^0/, '92');
  const text = `URGENT (${request.urgency}): ${request.units} unit(s) of ${request.blood_group} blood needed at ${request.hospital}, ${request.area ? request.area + ', ' : ''}${request.city}. Can you help? Contact: ${request.contact} - via Lifeline`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
