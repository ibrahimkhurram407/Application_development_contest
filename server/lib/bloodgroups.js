// Blood group compatibility (red cell transfusion rules).
export const BLOOD_GROUPS = ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'];

// recipient -> donor groups that can safely give to them
export const COMPATIBLE_DONORS = {
  'O-': ['O-'],
  'O+': ['O+', 'O-'],
  'A-': ['A-', 'O-'],
  'A+': ['A+', 'A-', 'O+', 'O-'],
  'B-': ['B-', 'O-'],
  'B+': ['B+', 'B-', 'O+', 'O-'],
  'AB-': ['AB-', 'A-', 'B-', 'O-'],
  'AB+': ['AB+', 'AB-', 'A+', 'A-', 'B+', 'B-', 'O+', 'O-'],
};

export function isValidGroup(g) {
  return BLOOD_GROUPS.includes(g);
}

export function donorsFor(recipient) {
  if (!isValidGroup(recipient)) throw new Error(`Invalid blood group: ${recipient}`);
  return [...COMPATIBLE_DONORS[recipient]];
}

export function canDonate(donor, recipient) {
  if (!isValidGroup(donor)) throw new Error(`Invalid blood group: ${donor}`);
  return donorsFor(recipient).includes(donor);
}

// donor -> recipient groups they can give to
export function recipientsOf(donor) {
  if (!isValidGroup(donor)) throw new Error(`Invalid blood group: ${donor}`);
  return BLOOD_GROUPS.filter((r) => COMPATIBLE_DONORS[r].includes(donor));
}
