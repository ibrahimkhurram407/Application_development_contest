export const STATUSES = ['Open', 'Donor Found', 'Fulfilled', 'Cancelled'];

const ALLOWED = {
  Open: ['Donor Found', 'Fulfilled', 'Cancelled'],
  'Donor Found': ['Open', 'Fulfilled', 'Cancelled'],
  Fulfilled: [],
  Cancelled: [],
};

export function canTransition(from, to) {
  return (ALLOWED[from] || []).includes(to);
}

export function assertTransition(from, to) {
  if (!STATUSES.includes(to)) throw httpError(400, `Unknown status: ${to}`);
  if (!canTransition(from, to)) throw httpError(400, `Cannot change status from ${from} to ${to}`);
}

export function httpError(status, message, fields) {
  const e = new Error(message);
  e.status = status;
  if (fields) e.fields = fields;
  return e;
}
