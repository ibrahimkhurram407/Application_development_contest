import { isValidGroup } from './bloodgroups.js';
import { httpError } from './status.js';

export const URGENCIES = ['Critical', 'High', 'Normal'];
const PHONE = /^(\+?92|0)3\d{9}$/;

const str = (v) => (typeof v === 'string' ? v.trim() : '');

export function normalizePhone(p) {
  return str(p).replace(/[\s-]/g, '');
}

function finish(errors, value) {
  if (Object.keys(errors).length) throw httpError(400, 'Please fix the highlighted fields', errors);
  return value;
}

export function validateDonor(body = {}, now = new Date()) {
  const e = {};
  const v = {
    name: str(body.name),
    phone: normalizePhone(body.phone),
    blood_group: str(body.blood_group),
    city: str(body.city),
    area: str(body.area),
    last_donation_date: str(body.last_donation_date) || null,
    available: body.available === undefined ? true : Boolean(body.available),
    donation_count: Number.isInteger(body.donation_count) ? body.donation_count : 0,
  };
  if (v.name.length < 2) e.name = 'Name must be at least 2 characters';
  if (v.name.length > 80) e.name = 'Name is too long';
  if (!PHONE.test(v.phone)) e.phone = 'Enter a valid mobile number, e.g. 03001234567';
  if (!isValidGroup(v.blood_group)) e.blood_group = 'Choose a valid blood group';
  if (!v.city) e.city = 'City is required';
  if (v.last_donation_date) {
    const d = new Date(v.last_donation_date);
    if (Number.isNaN(d.getTime())) e.last_donation_date = 'Invalid date';
    else if (d > now) e.last_donation_date = 'Date cannot be in the future';
  }
  if (v.donation_count < 0) e.donation_count = 'Must be 0 or more';
  return finish(e, v);
}

export function validateRequest(body = {}) {
  const e = {};
  const v = {
    blood_group: str(body.blood_group),
    units: Number(body.units),
    hospital: str(body.hospital),
    city: str(body.city),
    area: str(body.area),
    urgency: str(body.urgency) || 'Normal',
    contact: normalizePhone(body.contact),
    note: str(body.note).slice(0, 300),
  };
  if (!isValidGroup(v.blood_group)) e.blood_group = 'Choose a valid blood group';
  if (!Number.isInteger(v.units) || v.units < 1 || v.units > 10) e.units = 'Units must be a whole number from 1 to 10';
  if (v.hospital.length < 2) e.hospital = 'Hospital name is required';
  if (!v.city) e.city = 'City is required';
  if (!URGENCIES.includes(v.urgency)) e.urgency = 'Urgency must be Critical, High or Normal';
  if (!PHONE.test(v.contact)) e.contact = 'Enter a valid contact number, e.g. 03001234567';
  return finish(e, v);
}
