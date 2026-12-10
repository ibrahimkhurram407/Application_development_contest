export const DONATION_GAP_DAYS = 90;
const DAY = 86400000;

export function daysSince(dateStr, now = new Date()) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return Math.floor((startOfDay(now) - startOfDay(d)) / DAY);
}
function startOfDay(d) {
  const x = new Date(d);
  return Date.UTC(x.getUTCFullYear(), x.getUTCMonth(), x.getUTCDate());
}

/** Days until the donor may donate again (0 = eligible now). */
export function daysUntilEligible(lastDonation, now = new Date()) {
  const since = daysSince(lastDonation, now);
  if (since === null) return 0;
  return Math.max(0, DONATION_GAP_DAYS - since);
}

export function isEligible(donor, now = new Date()) {
  return Boolean(donor.available) && daysUntilEligible(donor.last_donation_date, now) === 0;
}

export function badgesFor(count = 0) {
  const tiers = [
    { min: 1, id: 'first', label: 'First Drop' },
    { min: 5, id: 'hero', label: 'Life Saver' },
    { min: 10, id: 'legend', label: 'Legend' },
  ];
  return tiers.filter((t) => count >= t.min);
}

/** One unit of whole blood can help up to 3 patients. */
export const livesSaved = (fulfilledUnits) => Math.max(0, fulfilledUnits) * 3;
