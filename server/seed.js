import { locate } from './lib/geo.js';

const FIRST = ['Ali', 'Ayesha', 'Hamza', 'Fatima', 'Usman', 'Zainab', 'Bilal', 'Maryam', 'Hassan', 'Sana', 'Omar', 'Hira', 'Ahmed', 'Iqra', 'Saad', 'Amna', 'Fahad', 'Noor', 'Zeeshan', 'Mahnoor', 'Talha', 'Rabia', 'Danish', 'Kiran', 'Imran', 'Sadia', 'Haris', 'Anum', 'Waleed', 'Mehwish', 'Junaid', 'Laiba', 'Shahzaib', 'Areeba', 'Kamran', 'Nimra', 'Asad', 'Bushra', 'Faisal', 'Saba'];
const LAST = ['Khan', 'Ahmed', 'Malik', 'Butt', 'Sheikh', 'Qureshi', 'Raza', 'Chaudhry', 'Mirza', 'Siddiqui'];
const PLACES = [
  ['Lahore', 'Gulberg'], ['Lahore', 'DHA'], ['Lahore', 'Model Town'], ['Lahore', 'Johar Town'], ['Lahore', 'Iqbal Town'], ['Lahore', 'Cantt'], ['Lahore', 'Shadman'], ['Lahore', 'Bahria Town'],
  ['Karachi', 'Clifton'], ['Karachi', 'Gulshan-e-Iqbal'], ['Karachi', 'DHA'], ['Islamabad', 'F-7'], ['Islamabad', 'G-9'], ['Rawalpindi', 'Saddar'], ['Faisalabad', 'Madina Town'],
];
// realistic-ish distribution: O+ and B+ most common in Pakistan
const GROUPS = ['O+', 'B+', 'A+', 'O+', 'B+', 'AB+', 'O-', 'A+', 'B-', 'O+', 'A-', 'AB-', 'B+', 'O+', 'A+', 'O-'];
const HOSPITALS = [
  ['Services Hospital', 'Lahore', 'Shadman'], ['Jinnah Hospital', 'Lahore', 'Iqbal Town'], ['Shaukat Khanum', 'Lahore', 'Johar Town'], ['Mayo Hospital', 'Lahore', 'Gulberg'],
  ['CMH Lahore', 'Lahore', 'Cantt'], ['Aga Khan Hospital', 'Karachi', 'Gulshan-e-Iqbal'], ['PIMS', 'Islamabad', 'G-9'], ['Doctors Hospital', 'Lahore', 'Johar Town'],
  ['Shalamar Hospital', 'Lahore', 'Gulberg'], ['Holy Family Hospital', 'Rawalpindi', 'Saddar'],
];

function daysAgo(n) { const d = new Date(); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); }
function hoursAgo(h) { return new Date(Date.now() - h * 3600000).toISOString().replace('T', ' ').slice(0, 19); }

export function seed(db) {
  db.exec('DELETE FROM responses; DELETE FROM requests; DELETE FROM donors; DELETE FROM sqlite_sequence;');
  const ins = db.prepare(`INSERT INTO donors (name, phone, blood_group, city, area, lat, lng, last_donation_date, donation_count, available, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  const gaps = [null, 200, 30, 120, 400, 60, 95, null, 150, 10, 365, 85, 240, null, 100];
  for (let i = 0; i < 40; i++) {
    const [city, area] = PLACES[i % PLACES.length];
    const [lat, lng] = locate(city, area);
    const jitter = () => (((i * 7919) % 100) - 50) / 5000;
    const gap = gaps[i % gaps.length];
    ins.run(`${FIRST[i]} ${LAST[i % LAST.length]}`, `030${String(10000000 + i * 1234567).slice(0, 8)}`, GROUPS[i % GROUPS.length], city, area,
      lat + jitter(), lng - jitter(), gap === null ? null : daysAgo(gap), gap === null ? 0 : (i % 12) + 1, i % 9 === 4 ? 0 : 1, hoursAgo(400 - i * 9));
  }
  const reqs = [
    ['O-', 3, 0, 'Critical', 'Open', 1, 'Road accident victim, emergency surgery'],
    ['B+', 2, 1, 'High', 'Open', 3, 'Thalassemia patient transfusion'],
    ['A+', 1, 2, 'Normal', 'Donor Found', 20, 'Scheduled chemotherapy support'],
    ['AB+', 2, 3, 'Critical', 'Open', 0.5, 'Post-delivery haemorrhage'],
    ['O+', 4, 4, 'High', 'Fulfilled', 50, 'Cardiac surgery'],
    ['B-', 1, 5, 'Normal', 'Open', 30, 'Planned surgery'],
    ['A-', 2, 6, 'High', 'Cancelled', 70, 'Patient transferred'],
    ['O+', 2, 7, 'Normal', 'Fulfilled', 120, 'Dengue platelet support'],
    ['AB-', 1, 8, 'Critical', 'Donor Found', 2, 'Kidney transplant'],
    ['B+', 3, 9, 'Normal', 'Fulfilled', 200, 'Burn unit'],
  ];
  const insR = db.prepare(`INSERT INTO requests (blood_group, units, hospital, city, area, lat, lng, urgency, contact, note, status, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  reqs.forEach(([g, u, h, urg, status, hAgo, note], i) => {
    const [hospital, city, area] = HOSPITALS[h];
    const [lat, lng] = locate(city, area);
    insR.run(g, u, hospital, city, area, lat, lng, urg, `0321${String(4500000 + i * 1111).padStart(7, '0')}`, note, status, hoursAgo(hAgo), hoursAgo(hAgo / 2));
  });
  // a few responses so detail pages look alive
  const resp = db.prepare(`INSERT OR IGNORE INTO responses (request_id, donor_id, response, created_at) VALUES (?,?,?,?)`);
  const pick = (g, n) => db.prepare(`SELECT id FROM donors WHERE blood_group = ? LIMIT ?`).all(g, n).map((r) => r.id);
  pick('A+', 2).forEach((id, k) => resp.run(3, id, k ? 'declined' : 'accepted', hoursAgo(10)));
  pick('O+', 2).forEach((id) => resp.run(5, id, 'accepted', hoursAgo(40)));
  pick('AB-', 1).forEach((id) => resp.run(9, id, 'accepted', hoursAgo(1)));
  pick('O-', 1).forEach((id) => resp.run(1, id, 'declined', hoursAgo(0.3)));
  return { donors: 40, requests: reqs.length };
}
