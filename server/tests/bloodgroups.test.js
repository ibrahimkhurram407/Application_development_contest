import { describe, it, expect } from 'vitest';
import { BLOOD_GROUPS, canDonate, donorsFor, recipientsOf } from '../lib/bloodgroups.js';

// Independent truth table: rows = recipient, columns = donor in BLOOD_GROUPS order (O- O+ A- A+ B- B+ AB- AB+)
const TABLE = {
  'O-':  [1, 0, 0, 0, 0, 0, 0, 0],
  'O+':  [1, 1, 0, 0, 0, 0, 0, 0],
  'A-':  [1, 0, 1, 0, 0, 0, 0, 0],
  'A+':  [1, 1, 1, 1, 0, 0, 0, 0],
  'B-':  [1, 0, 0, 0, 1, 0, 0, 0],
  'B+':  [1, 1, 0, 0, 1, 1, 0, 0],
  'AB-': [1, 0, 1, 0, 1, 0, 1, 0],
  'AB+': [1, 1, 1, 1, 1, 1, 1, 1],
};

describe('blood group compatibility', () => {
  for (const recipient of BLOOD_GROUPS) {
    for (const [i, donor] of BLOOD_GROUPS.entries()) {
      const ok = Boolean(TABLE[recipient][i]);
      it(`${donor} ${ok ? 'can' : 'cannot'} give to ${recipient}`, () => {
        expect(canDonate(donor, recipient)).toBe(ok);
      });
    }
  }
  it('O- is the universal donor', () => expect(recipientsOf('O-')).toEqual(BLOOD_GROUPS));
  it('AB+ is the universal recipient', () => expect(donorsFor('AB+').sort()).toEqual([...BLOOD_GROUPS].sort()));
  it('AB+ can only give to AB+', () => expect(recipientsOf('AB+')).toEqual(['AB+']));
  it('rejects invalid groups', () => {
    expect(() => donorsFor('C+')).toThrow(/Invalid/);
    expect(() => canDonate('X', 'A+')).toThrow(/Invalid/);
  });
});
