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
import { toCsv } from './lib/csv.js';
import { seed, DEMO_ACCOUNTS } from './seed.js';
import { sessionStore, authenticate, requireUser, requireRole, verifyPassword, validateCredentials, createUser, publicUser, sessionCookie } from './auth.js';

const URGENCY_ORDER = "CASE urgency WHEN 'Critical' THEN 0 WHEN 'High' THEN 1 ELSE 2 END";

export function createApp({ db = openDb(), staticDir } = {}) {
  const app = express();
  app.set('trust proxy', 'loopback');
  const sessions = sessionStore(db);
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
  api.use(authenticate(sessions));

  api.get('/health', (req, res) => res.json({ ok: true, time: new Date().toISOString() }));
  api.get('/meta', (req, res) => res.json({ bloodGroups: BLOOD_GROUPS, cities: CITIES, locations: LOCATIONS, urgencies: ['Critical', 'High', 'Normal'] }));
  // ---- Auth (public)
  const me = (u) => {
    const user = publicUser(u);
    if (user?.donor_id) { const d = getDonor(user.donor_id); user.donor = d ? decorateDonor(d) : null; }
    return user;
  };
  const startSession = (req, res, userId) => {
    res.setHeader('Set-Cookie', sessionCookie(req, sessions.create(userId)));
    return me(db.prepare('SELECT * FROM users WHERE id = ?').get(userId));
  };
  api.get('/auth/demo', (req, res) => res.json(DEMO_ACCOUNTS));
  api.post('/auth/login', (req, res) => {
    const { email, password } = req.body || {};
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get(String(email || '').trim().toLowerCase());
    if (!u || !verifyPassword(password || '', u.password_hash)) throw httpError(401, 'Wrong email or password', { password: 'Wrong email or password' });
    res.json({ user: startSession(req, res, u.id) });
  });
  api.post('/auth/logout', (req, res) => {
    sessions.destroy(req.token);
    res.setHeader('Set-Cookie', sessionCookie(req, null));
    res.json({ ok: true });
  });
  api.get('/auth/me', (req, res) => res.json({ user: req.user ? me(req.user) : null }));
  const emailFree = (email) => { if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw httpError(409, 'An account with this email already exists', { email: 'Email already registered' }); };
  api.post('/auth/register/donor', (req, res) => {
    const cred = validateCredentials(req.body);
    const v = withCoords(validateDonor(req.body));
    emailFree(cred.email);
    if (db.prepare('SELECT 1 FROM donors WHERE phone = ?').get(v.phone)) throw httpError(409, 'A donor with this phone already exists', { phone: 'Phone already registered' });
    const r = db.prepare(`INSERT INTO donors (name, phone, blood_group, city, area, lat, lng, last_donation_date, donation_count, available)
      VALUES (?,?,?,?,?,?,?,?,?,?)`).run(v.name, v.phone, v.blood_group, v.city, v.area, v.lat, v.lng, v.last_donation_date, v.donation_count, v.available ? 1 : 0);
    const id = createUser(db, { email: cred.email, password: cred.password, role: 'donor', name: v.name, donor_id: Number(r.lastInsertRowid), phone: v.phone, city: v.city, area: v.area });
    hub.emit('donor', { action: 'created', donor: decorateDonor(getDonor(r.lastInsertRowid)) });
    res.status(201).json({ user: startSession(req, res, id) });
  });
  api.post('/auth/register/hospital', (req, res) => {
    const cred = validateCredentials(req.body);
    const b = req.body || {};
    const e = {};
    const hospital = String(b.hospital || '').trim(); const name = String(b.name || '').trim(); const city = String(b.city || '').trim();
    const phone = String(b.phone || '').replace(/[\s-]/g, '');
    if (hospital.length < 2) e.hospital = 'Hospital name is required';
    if (name.length < 2) e.name = 'Contact person is required';
    if (!city) e.city = 'City is required';
    if (!/^(\+?92|0)3\d{9}$/.test(phone)) e.phone = 'Enter a valid mobile number, e.g. 03001234567';
    if (Object.keys(e).length) throw httpError(400, 'Please fix the highlighted fields', e);
    emailFree(cred.email);
    const id = createUser(db, { email: cred.email, password: cred.password, role: 'hospital', name, hospital, city, area: String(b.area || '').trim(), phone });
    res.status(201).json({ user: startSession(req, res, id) });
  });

  // ---- Everything below needs a signed-in user
  api.use(requireUser);
  api.get('/events', hub.handler);
  const isSelf = (req, id) => req.user.role === 'donor' && Number(req.user.donor_id) === Number(id);
  const canEditDonor = (req, id) => { if (!(req.user.role === 'admin' || req.user.role === 'hospital' || isSelf(req, id))) throw httpError(403, 'You can only edit your own donor profile'); };
  const ownsRequest = (req, r) => req.user.role === 'admin' || (req.user.role === 'hospital' && (r.created_by === req.user.id || r.hospital === req.user.hospital));

  // ---- Donors
  function listDonors(query) {
    const { bloodGroup, city, available, q } = query;
    const where = []; const args = [];
    if (bloodGroup) { where.push('blood_group = ?'); args.push(bloodGroup); }
    if (city) { where.push('city = ?'); args.push(city); }
    if (available !== undefined) { where.push('available = ?'); args.push(available === 'true' ? 1 : 0); }
    if (q) { where.push('(name LIKE ? OR phone LIKE ? OR area LIKE ? OR city LIKE ? OR blood_group = ?)'); args.push(`%${q}%`, `%${q}%`, `%${q}%`, `%${q}%`, q.trim().toUpperCase()); }
    const rows = db.prepare(`SELECT * FROM donors ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY created_at DESC, id DESC`).all(...args);
    return rows.map(decorateDonor);
  }
  api.get('/donors', (req, res) => res.json(listDonors(req.query)));
  api.get('/donors/:id', (req, res) => res.json(decorateDonor(must(getDonor(req.params.id), 'Donor'))));
  api.post('/donors', requireRole('admin', 'hospital'), (req, res) => {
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
    canEditDonor(req, cur.id);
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
    canEditDonor(req, cur.id);
    if (typeof req.body.available !== 'boolean') throw httpError(400, 'available must be true or false', { available: 'Must be true or false' });
    db.prepare('UPDATE donors SET available = ? WHERE id = ?').run(req.body.available ? 1 : 0, cur.id);
    const donor = decorateDonor(getDonor(cur.id));
    hub.emit('donor', { action: 'updated', donor });
    res.json(donor);
  });
  api.delete('/donors/:id', requireRole('admin'), (req, res) => {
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

  function listRequests(query) {
    const { status, urgency, bloodGroup, city } = query;
    const where = []; const args = [];
    if (status) { where.push('status = ?'); args.push(status); }
    if (urgency) { where.push('urgency = ?'); args.push(urgency); }
    if (bloodGroup) { where.push('blood_group = ?'); args.push(bloodGroup); }
    if (city) { where.push('city = ?'); args.push(city); }
    const rows = db.prepare(`SELECT * FROM requests ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY CASE status WHEN 'Open' THEN 0 WHEN 'Donor Found' THEN 1 ELSE 2 END, ${URGENCY_ORDER}, created_at DESC, id DESC`).all(...args);
    return rows.map(summary);
  }
  api.get('/requests', (req, res) => res.json(listRequests(req.query)));

  // ---- CSV exports (admin: everything; hospital: all donors, its own requests and their responses)
  const sendCsv = (res, name, columns, rows) => {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="lifeline-${name}-${new Date().toISOString().slice(0, 10)}.csv"`);
    res.send('\uFEFF' + toCsv(columns, rows)); // BOM so Excel reads UTF-8
  };
  const myRequests = (req, rows) => (req.user.role === 'admin' ? rows : rows.filter((r) => ownsRequest(req, r)));
  api.get('/export/donors.csv', requireRole('admin', 'hospital'), (req, res) => {
    sendCsv(res, 'donors', [
      ['id', 'ID'], ['name', 'Name'], ['phone', 'Phone'], ['blood_group', 'Blood group'], ['city', 'City'], ['area', 'Area'],
      ['last_donation_date', 'Last donation'], ['donation_count', 'Donations'], [(d) => (d.available ? 'Yes' : 'No'), 'Available'],
      [(d) => (d.eligible ? 'Yes' : 'No'), 'Eligible now'], ['days_until_eligible', 'Days until eligible'], ['created_at', 'Registered at'],
    ], listDonors(req.query));
  });
  api.get('/export/requests.csv', requireRole('admin', 'hospital'), (req, res) => {
    sendCsv(res, 'requests', [
      ['id', 'ID'], ['blood_group', 'Blood group'], ['units', 'Units'], ['hospital', 'Hospital'], ['city', 'City'], ['area', 'Area'],
      ['urgency', 'Urgency'], ['status', 'Status'], ['contact', 'Contact'], ['note', 'Note'], ['accepted_count', 'Donors coming'],
      ['declined_count', 'Donors declined'], ['created_at', 'Created at'], ['updated_at', 'Updated at'],
    ], myRequests(req, listRequests(req.query)));
  });
  api.get('/export/responses.csv', requireRole('admin', 'hospital'), (req, res) => {
    const ids = new Set(myRequests(req, listRequests({})).map((r) => r.id));
    const rows = db.prepare(`SELECT x.request_id, q.hospital, q.blood_group AS needed, d.name, d.phone, d.blood_group, x.response, x.created_at
      FROM responses x JOIN requests q ON q.id = x.request_id JOIN donors d ON d.id = x.donor_id ORDER BY x.created_at DESC`).all().filter((r) => ids.has(r.request_id));
    sendCsv(res, 'responses', [
      ['request_id', 'Request ID'], ['hospital', 'Hospital'], ['needed', 'Blood needed'], ['name', 'Donor'], ['phone', 'Donor phone'],
      ['blood_group', 'Donor blood group'], ['response', 'Response'], ['created_at', 'Responded at'],
    ], rows);
  });
  api.get('/requests/:id', (req, res) => {
    const r = must(getRequest(req.params.id), 'Request');
    const open = r.status === 'Open' || r.status === 'Donor Found';
    res.json({ ...summary(r), responses: responsesFor(r.id), matches: open ? findMatches(r) : [], compatible_groups: donorsFor(r.blood_group) });
  });
  api.post('/requests', requireRole('admin', 'hospital'), (req, res) => {
    const body = req.user.role === 'hospital' ? { ...req.body, hospital: req.user.hospital } : req.body;
    const v = withCoords(validateRequest(body));
    const r = db.prepare(`INSERT INTO requests (blood_group, units, hospital, city, area, lat, lng, urgency, contact, note, created_by)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`).run(v.blood_group, v.units, v.hospital, v.city, v.area, v.lat, v.lng, v.urgency, v.contact, v.note, req.user.id);
    const request = summary(getRequest(r.lastInsertRowid));
    hub.emit('request', { action: 'created', request, actor: req.user.id });
    res.status(201).json({ ...request, matches: findMatches(request) });
  });
  api.patch('/requests/:id/status', (req, res) => {
    const r = must(getRequest(req.params.id), 'Request');
    if (!ownsRequest(req, r)) throw httpError(403, 'Only the hospital that posted this request (or an admin) can change its status');
    if (r.status === req.body.status) return res.json(summary(r)); // already there: no-op, no notification
    assertTransition(r.status, req.body.status);
    db.prepare(`UPDATE requests SET status = ?, updated_at = datetime('now') WHERE id = ?`).run(req.body.status, r.id);
    if (req.body.status === 'Fulfilled') {
      // credit accepted donors with a donation today
      const today = new Date().toISOString().slice(0, 10);
      db.prepare(`UPDATE donors SET donation_count = donation_count + 1, last_donation_date = ? WHERE id IN
        (SELECT donor_id FROM responses WHERE request_id = ? AND response = 'accepted')`).run(today, r.id);
    }
    const request = summary(getRequest(r.id));
    hub.emit('request', { action: 'status', request, actor: req.user.id });
    res.json(request);
  });
  api.post('/requests/:id/responses', (req, res) => {
    const r = must(getRequest(req.params.id), 'Request');
    let donorId = req.body.donorId;
    if (req.user.role === 'donor') {
      if (donorId && Number(donorId) !== Number(req.user.donor_id)) throw httpError(403, 'Donors can only respond for themselves');
      donorId = req.user.donor_id;
    } else if (!ownsRequest(req, r)) throw httpError(403, 'Only the posting hospital or an admin can log responses for donors');
    const donor = must(getDonor(donorId), 'Donor');
    const response = req.body.response;
    if (!['accepted', 'declined'].includes(response)) throw httpError(400, 'response must be accepted or declined', { response: 'Invalid response' });
    if (!(r.status === 'Open' || r.status === 'Donor Found')) throw httpError(400, `Request is ${r.status}; it no longer takes responses`);
    if (!donorsFor(r.blood_group).includes(donor.blood_group)) throw httpError(400, `${donor.blood_group} cannot donate to ${r.blood_group}`);
    if (response === 'accepted' && !isEligible(donor)) throw httpError(400, 'Donor is not currently eligible to donate');
    const prev = db.prepare('SELECT response FROM responses WHERE request_id = ? AND donor_id = ?').get(r.id, donor.id);
    if (prev?.response === response) {
      // same answer again: nothing changes, no new notification
      return res.status(200).json({ request: summary(r), responses: responsesFor(r.id), unchanged: true });
    }
    db.prepare(`INSERT INTO responses (request_id, donor_id, response) VALUES (?,?,?)
      ON CONFLICT(request_id, donor_id) DO UPDATE SET response = excluded.response, created_at = datetime('now')`).run(r.id, donor.id, response);
    if (response === 'accepted' && r.status === 'Open') {
      db.prepare(`UPDATE requests SET status = 'Donor Found', updated_at = datetime('now') WHERE id = ?`).run(r.id);
    }
    const request = summary(getRequest(r.id));
    hub.emit('response', { request, donor: { id: donor.id, name: donor.name, blood_group: donor.blood_group }, response, actor: req.user.id, statusChanged: request.status !== r.status });
    res.status(201).json({ request, responses: responsesFor(r.id) });
  });

  // ---- Search
  api.get('/search', (req, res) => {
    const { bloodGroup, city, area, q } = req.query;
    if (!isValidGroup(bloodGroup)) throw httpError(400, 'Choose a valid blood group', { bloodGroup: 'Required' });
    const c = locate(city, area);
    const pseudo = { blood_group: bloodGroup, city: city || null, area, urgency: req.query.urgency || 'Normal', units: 1, hospital: 'your location', contact: '', lat: c?.[0] ?? null, lng: c?.[1] ?? null };
    const needle = String(q || '').trim().toLowerCase();
    const results = findMatches(pseudo).filter((d) => !needle || [d.name, d.phone, d.area, d.city].some((x) => String(x || '').toLowerCase().includes(needle)));
    res.json({ bloodGroup, compatibleGroups: donorsFor(bloodGroup), center: c, results });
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

  api.post('/admin/seed', requireRole('admin'), (req, res) => {
    const result = seed(db);
    hub.emit('reset', result);
    res.json(result);
  });

  api.use((req, res) => res.status(404).json({ error: 'Not found' }));
  app.use('/api', api);

  if (staticDir && fs.existsSync(staticDir)) {
    app.use(express.static(staticDir, { maxAge: '1h' }));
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
