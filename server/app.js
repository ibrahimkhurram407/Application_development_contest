import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { openDb } from './db.js';
import { createHub } from './events.js';
import { donorsFor, BLOOD_GROUPS, isValidGroup } from './lib/bloodgroups.js';
import { isEligible, daysUntilEligible, badgesFor, livesSaved } from './lib/eligibility.js';
import { assertTransition, httpError } from './lib/status.js';
import { validateDonor, validateRequest } from './lib/validation.js';
import { matchScore, whatsappLink } from './lib/matchScore.js';
import { locate, CITIES, LOCATIONS } from './lib/geo.js';
import { seed } from './seed.js';

const URGENCY_ORDER = "CASE urgency WHEN 'Critical' THEN 0 WHEN 'High' THEN 1 ELSE 2 END";

export function createApp({ db = openDb(), staticDir } = {}) {
  const app = express();
  const hub = createHub();
  app.use(express.json({ limit: '100kb' }));

  const decorateDonor = (d) => ({
    ...d,
    available: Boolean(d.available),
    eligible: isEligible(d),
    days_until_eligible: daysUntilEligible(d.last_donation_date),
    badges: badgesFor(d.donation_count),
  });
  const getDonor = (id) => db.prepare('SELECT * FROM donors WHERE id = ?').get(id);
  const getRequest = (id) => db.prepare('SELECT * FROM requests WHERE id = ?').get(id);
  const must = (row, what) => { if (!row) throw httpError(404, `${what} not found`); return row; };
  const withCoords = (v) => { const c = locate(v.city, v.area); return { ...v, lat: c?.[0] ?? null, lng: c?.[1] ?? null }; };

  function findMatches(request, { limit = 50 } = {}) {
    const groups = donorsFor(request.blood_group);
    const rows = db.prepare(`SELECT * FROM donors WHERE available = 1 AND blood_group IN (${groups.map(() => '?').join(',')})`).all(...groups);
    return rows
      .filter((d) => isEligible(d))
      .map((d) => ({ ...decorateDonor(d), match: matchScore(d, request), whatsapp: whatsappLink(d.phone, request) }))
      .filter((d) => !request.city || d.city === request.city || (d.match.km !== null && d.match.km <= 60))
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, limit);
  }

  const api = express.Router();

  api.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
  api.get('/meta', (req, res) => res.json({ bloodGroups: BLOOD_GROUPS, cities: CITIES, locations: LOCATIONS, urgencies: ['Critical', 'High', 'Normal'] }));
  api.get('/events', hub.handler);

  // ---- Donors
  api.get('/donors', (req, res) => {
    const { bloodGroup, city, available, q } = req.query;
    const where = []; const args = [];
    if (bloodGroup) { where.push('blood_group = ?'); args.push(bloodGroup); }
    if (city) { where.push('city = ?'); args.push(city); }
    if (available !== undefined) { where.push('available = ?'); args.push(available === 'true' ? 1 : 0); }
    if (q) { where.push('(name LIKE ? OR phone LIKE ? OR area LIKE ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`); }
    const rows = db.prepare(`SELECT * FROM donors ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC`).all(...args);
    res.json(rows.map(decorateDonor));
  });
  api.get('/donors/:id', (req, res) => res.json(decorateDonor(must(getDonor(req.params.id), 'Donor'))));
  api.post('/donors', (req, res) => {
    const v = withCoords(validateDonor(req.body));
    if (db.prepare('SELECT 1 FROM donors WHERE phone = ?').get(v.phone)) throw httpError(409, 'A donor with this phone already exists', { phone: 'Phone already registered' });
    const r = db.prepare(`INSERT INTO donors (name, phone, blood_group, city, area, lat, lng, last_donation_date, donation_count, available)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(v.name, v.phone, v.blood_group, v.city, v.area, v.lat, v.lng, v.last_donation_date, v.donation_count, v.available ? 1 : 0);
    const donor = decorateDonor(getDonor(r.lastInsertRowid));
    hub.emit('donor', { action: 'created', donor });
    res.status(201).json(donor);
  });
  api.put('/donors/:id', (req, res) => {
    const cur = must(getDonor(req.params.id), 'Donor');
    const v = withCoords(validateDonor({ ...cur, available: Boolean(cur.available), ...req.body }));
    const clash = db.prepare('SELECT id FROM donors WHERE phone = ? AND id != ?').get(v.phone, cur.id);
    if (clash) throw httpError(409, 'A donor with this phone already exists', { phone: 'Phone already registered' });
    db.prepare(`UPDATE donors SET name=?, phone=?, blood_group=?, city=?, area=?, lat=?, lng=?, last_donation_date=?, donation_count=?, available=? WHERE id=?`)
      .run(v.name, v.phone, v.blood_group, v.city, v.area, v.lat, v.lng, v.last_donation_date, v.donation_count, v.available ? 1 : 0, cur.id);
    const donor = decorateDonor(getDonor(cur.id));
    hub.emit('donor', { action: 'updated', donor });
    res.json(donor);
  });
  api.patch('/donors/:id/availability', (req, res) => {
    const cur = must(getDonor(req.params.id), 'Donor');
    if (typeof req.body.available !== 'boolean') throw httpError(400, 'available must be true or false', { available: 'Must be true or false' });
    db.prepare('UPDATE donors SET available = ? WHERE id = ?').run(req.body.available ? 1 : 0, cur.id);
    const donor = decorateDonor(getDonor(cur.id));
    hub.emit('donor', { action: 'updated', donor });
    res.json(donor);
  });
  api.delete('/donors/:id', (req, res) => {
    must(getDonor(req.params.id), 'Donor');
    db.prepare('DELETE FROM donors WHERE id = ?').run(req.params.id);
    hub.emit('donor', { action: 'deleted', id: Number(req.params.id) });
    res.status(204).end();
  });

  // ---- Requests
  const responsesFor = (id) => db.prepare(`SELECT r.*, d.name, d.phone, d.blood_group, d.city, d.area FROM responses r
    JOIN donors d ON d.id = r.donor_id WHERE r.request_id = ? ORDER BY r.created_at DESC, r.id DESC`).all(id);
  const summary = (r) => {
    const counts = db.prepare(`SELECT SUM(response='accepted') a, SUM(response='declined') d FROM responses WHERE request_id = ?`).get(r.id);
    return { ...r, accepted_count: counts.a || 0, declined_count: counts.d || 0 };
  };

  api.get('/requests', (req, res) => {
    const { status, urgency, bloodGroup, city } = req.query;
    const where = []; const args = [];
    if (status) { where.push('status = ?'); args.push(status); }
    if (urgency) { where.push('urgency = ?'); args.push(urgency); }
    if (bloodGroup) { where.push('blood_group = ?'); args.push(bloodGroup); }
    if (city) { where.push('city = ?'); args.push(city); }
    const rows = db.prepare(`SELECT * FROM requests ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY CASE status WHEN 'Open' THEN 0 WHEN 'Donor Found' THEN 1 ELSE 2 END, ${URGENCY_ORDER}, created_at DESC, id DESC`).all(...args);
    res.json(rows.map(summary));
  });
  api.get('/requests/:id', (req, res) => {
    const r = must(getRequest(req.params.id), 'Request');
    const open = r.status === 'Open' || r.status === 'Donor Found';
    res.json({ ...summary(r), responses: responsesFor(r.id), matches: open ? findMatches(r) : [], compatible_groups: donorsFor(r.blood_group) });
  });
  api.post('/requests', (req, res) => {
    const v = withCoords(validateRequest(req.body));
    const r = db.prepare(`INSERT INTO requests (blood_group, units, hospital, city, area, lat, lng, urgency, contact, note)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(v.blood_group, v.units, v.hospital, v.city, v.area, v.lat, v.lng, v.urgency, v.contact, v.note);
    const request = summary(getRequest(r.lastInsertRowid));
    hub.emit('request', { action: 'created', request });
    res.status(201).json({ ...request, matches: findMatches(request, { limit: 5 }) });
  });
  api.patch('/requests/:id/status', (req, res) => {
    const r = must(getRequest(req.params.id), 'Request');
    assertTransition(r.status, req.body.status);
    db.prepare(`UPDATE requests SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(req.body.status, r.id);
    if (req.body.status === 'Fulfilled') {
      // credit accepted donors with a donation today
      const today = new Date().toISOString().slice(0, 10);
      db.prepare(`UPDATE donors SET donation_count = donation_count + 1, last_donation_date = ? WHERE id IN
        (SELECT donor_id FROM responses WHERE request_id = ? AND response = 'accepted')`).run(today, r.id);
    }
    const request = summary(getRequest(r.id));
    hub.emit('request', { action: 'status', request });
    res.json(request);
  });
  api.post('/requests/:id/responses', (req, res) => {
    const r = must(getRequest(req.params.id), 'Request');
    const donor = must(getDonor(req.body.donorId), 'Donor');
    const response = req.body.response;
    if (!['accepted', 'declined'].includes(response)) throw httpError(400, 'response must be accepted or declined', { response: 'Invalid response' });
    if (!(r.status === 'Open' || r.status === 'Donor Found')) throw httpError(400, `Request is ${r.status}; it no longer takes responses`);
    if (!donorsFor(r.blood_group).includes(donor.blood_group)) throw httpError(400, `${donor.blood_group} cannot donate to ${r.blood_group}`);
    if (response === 'accepted' && !isEligible(donor)) throw httpError(400, 'Donor is not currently eligible to donate');
    db.prepare(`INSERT INTO responses (request_id, donor_id, response) VALUES (?,?,?)
      ON CONFLICT(request_id, donor_id) DO UPDATE SET response = excluded.response, created_at = datetime('now')`).run(r.id, donor.id, response);
    if (response === 'accepted' && r.status === 'Open') {
      db.prepare(`UPDATE requests SET status = 'Donor Found', updated_at = datetime('now') WHERE id = ?`).run(r.id);
    }
    const request = summary(getRequest(r.id));
    hub.emit('response', { request, donor: { id: donor.id, name: donor.name, blood_group: donor.blood_group }, response });
    res.status(201).json({ request, responses: responsesFor(r.id) });
  });

  // ---- Search
  api.get('/search', (req, res) => {
    const { bloodGroup, city, area } = req.query;
    if (!isValidGroup(bloodGroup)) throw httpError(400, 'Choose a valid blood group', { bloodGroup: 'Required' });
    const c = locate(city, area);
    const pseudo = { blood_group: bloodGroup, city: city || null, area, urgency: req.query.urgency || 'Normal', units: 1, hospital: 'your location', contact: '', lat: c?.[0] ?? null, lng: c?.[1] ?? null };
    res.json({ bloodGroup, compatibleGroups: donorsFor(bloodGroup), center: c, results: findMatches(pseudo) });
  });

  // ---- Stats
  api.get('/stats', (req, res) => {
    const donors = db.prepare('SELECT * FROM donors').all();
    const byGroup = Object.fromEntries(BLOOD_GROUPS.map((g) => [g, { total: 0, available: 0 }]));
    for (const d of donors) { byGroup[d.blood_group].total++; if (isEligible(d)) byGroup[d.blood_group].available++; }
    const st = Object.fromEntries(db.prepare('SELECT status, COUNT(*) n FROM requests GROUP BY status').all().map((x) => [x.status, x.n]));
    const units = db.prepare(`SELECT COALESCE(SUM(units),0) u FROM requests WHERE status = 'Fulfilled'`).get().u;
    const urg = Object.fromEntries(db.prepare(`SELECT urgency, COUNT(*) n FROM requests WHERE status IN ('Open','Donor Found') GROUP BY urgency`).all().map((x) => [x.urgency, x.n]));
    const total = Object.values(st).reduce((a, b) => a + b, 0);
    res.json({
      totalDonors: donors.length,
      availableDonors: donors.filter((d) => isEligible(d)).length,
      byGroup,
      totalRequests: total,
      byStatus: { Open: st.Open || 0, 'Donor Found': st['Donor Found'] || 0, Fulfilled: st.Fulfilled || 0, Cancelled: st.Cancelled || 0 },
      fulfilled: st.Fulfilled || 0,
      pending: (st.Open || 0) + (st['Donor Found'] || 0),
      activeByUrgency: { Critical: urg.Critical || 0, High: urg.High || 0, Normal: urg.Normal || 0 },
      livesSaved: livesSaved(units),
      liveViewers: hub.size,
    });
  });

  api.post('/admin/seed', (req, res) => {
    const result = seed(db);
    hub.emit('reset', result);
    res.json(result);
  });

  api.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use('/api', api);

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir, { maxAge: '1h', index: false }));
    app.get(/^(?!\/api).*/, (req, res) => res.sendFile(path.join(staticDir, 'index.html')));
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || (err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Server error' : err.message, fields: err.fields });
  });

  app.locals.hub = hub;
  app.locals.db = db;
  return app;
}
