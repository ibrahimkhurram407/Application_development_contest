import { describe, it, expect } from 'vitest';
import { validateDonor, validateRequest } from '../lib/validation.js';

const donor = { name: 'Ali Khan', phone: '0300 1234567', blood_group: 'O+', city: 'Lahore', area: 'Gulberg' };
const req = { blood_group: 'A+', units: 2, hospital: 'Services Hospital', city: 'Lahore', urgency: 'Critical', contact: '03211234567' };
const fieldsOf = (fn) => { try { fn(); return {}; } catch (e) { return e.fields; } };

describe('donor validation', () => {
  it('accepts a valid donor and normalises phone', () => expect(validateDonor(donor).phone).toBe('03001234567'));
  it('accepts +92 numbers', () => expect(validateDonor({ ...donor, phone: '+923001234567' }).phone).toBe('+923001234567'));
  it('requires name, valid phone, group, city', () => {
    const f = fieldsOf(() => validateDonor({}));
    expect(Object.keys(f).sort()).toEqual(['blood_group', 'city', 'name', 'phone']);
  });
  it('rejects bad phone', () => expect(fieldsOf(() => validateDonor({ ...donor, phone: '12345' })).phone).toBeTruthy());
  it('rejects invalid blood group', () => expect(fieldsOf(() => validateDonor({ ...donor, blood_group: 'Z+' })).blood_group).toBeTruthy());
  it('rejects a future donation date', () => {
    const f = fieldsOf(() => validateDonor({ ...donor, last_donation_date: '2999-01-01' }));
    expect(f.last_donation_date).toMatch(/future/);
  });
});

describe('request validation', () => {
  it('accepts a valid request', () => expect(validateRequest(req).units).toBe(2));
  it('defaults urgency to Normal', () => expect(validateRequest({ ...req, urgency: undefined }).urgency).toBe('Normal'));
  it.each([0, 11, 2.5, 'abc'])('rejects units=%s', (units) => expect(fieldsOf(() => validateRequest({ ...req, units })).units).toBeTruthy());
  it('rejects unknown urgency', () => expect(fieldsOf(() => validateRequest({ ...req, urgency: 'Panic' })).urgency).toBeTruthy());
  it('requires hospital and contact', () => {
    const f = fieldsOf(() => validateRequest({ ...req, hospital: '', contact: '' }));
    expect(f.hospital && f.contact).toBeTruthy();
  });
});
