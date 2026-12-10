import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { openDb } from '../db.js';

let app;
const donor = (o = {}) => ({ name: 'Test Donor', phone: '03001112233', blood_group: 'O-', city: 'Lahore', area: 'Gulberg', ...o });
const bloodReq = (o = {}) => ({ blood_group: 'A+', units: 2, hospital: 'Mayo Hospital', city: 'Lahore', area: 'Gulberg', urgency: 'Critical', contact: '03214445566', ...o });

beforeEach(() => { app = createApp({ db: openDb(':memory:') }); });

describe('donors API', () => {
  it('registers a donor with coordinates and eligibility', async () => {
    const r = await request(app).post('/api/donors').send(donor()).expect(201);
    expect(r.body).toMatchObject({ id: 1, blood_group: 'O-', eligible: true, available: true });
    expect(r.body.lat).toBeTypeOf('number');
  });
  it('returns field errors on invalid input', async () => {
    const r = await request(app).post('/api/donors').send({ name: 'A' }).expect(400);
    expect(r.body.fields).toHaveProperty('phone');
  });
  it('rejects duplicate phone with 409', async () => {
    await request(app).post('/api/donors').send(donor()).expect(201);
    await request(app).post('/api/donors').send(donor({ name: 'Other' })).expect(409);
  });
  it('toggles availability and filters by it', async () => {
    await request(app).post('/api/donors').send(donor()).expect(201);
    await request(app).patch('/api/donors/1/availability').send({ available: false }).expect(200);
    const r = await request(app).get('/api/donors?available=true').expect(200);
    expect(r.body).toHaveLength(0);
  });
  it('updates and deletes a donor', async () => {
    await request(app).post('/api/donors').send(donor()).expect(201);
    const u = await request(app).put('/api/donors/1').send({ city: 'Karachi', area: 'Clifton' }).expect(200);
    expect(u.body.city).toBe('Karachi');
    await request(app).delete('/api/donors/1').expect(204);
    await request(app).get('/api/donors/1').expect(404);
  });
});

describe('requests, search and responses', () => {
  beforeEach(async () => {
    await request(app).post('/api/donors').send(donor({ blood_group: 'O-', phone: '03000000001' }));
    await request(app).post('/api/donors').send(donor({ blood_group: 'A+', phone: '03000000002' }));
    await request(app).post('/api/donors').send(donor({ blood_group: 'B+', phone: '03000000003' }));
    await request(app).post('/api/donors').send(donor({ blood_group: 'A-', phone: '03000000004', last_donation_date: new Date().toISOString().slice(0, 10) }));
  });

  it('search returns only compatible, eligible donors ranked by score', async () => {
    const r = await request(app).get('/api/search?bloodGroup=A%2B&city=Lahore').expect(200);
    const groups = r.body.results.map((d) => d.blood_group);
    expect(groups).toEqual(['A+', 'O-']); // B+ incompatible, A- donated today
    expect(r.body.results[0].match.score).toBeGreaterThanOrEqual(r.body.results[1].match.score);
    expect(r.body.compatibleGroups).toEqual(['A+', 'A-', 'O+', 'O-']);
  });
  it('search validates blood group', async () => { await request(app).get('/api/search?bloodGroup=Q').expect(400); });

  it('full flow: create -> accept -> Donor Found -> Fulfilled', async () => {
    const c = await request(app).post('/api/requests').send(bloodReq()).expect(201);
    expect(c.body.status).toBe('Open');
    expect(c.body.matches.length).toBe(2);
    const a = await request(app).post('/api/requests/1/responses').send({ donorId: 2, response: 'accepted' }).expect(201);
    expect(a.body.request.status).toBe('Donor Found');
    await request(app).patch('/api/requests/1/status').send({ status: 'Fulfilled' }).expect(200);
    const d = await request(app).get('/api/donors/2');
    expect(d.body.donation_count).toBe(1);
    expect(d.body.eligible).toBe(false);
    await request(app).patch('/api/requests/1/status').send({ status: 'Open' }).expect(400);
  });
  it('rejects responses from incompatible donors', async () => {
    await request(app).post('/api/requests').send(bloodReq()).expect(201);
    const r = await request(app).post('/api/requests/1/responses').send({ donorId: 3, response: 'accepted' }).expect(400);
    expect(r.body.error).toMatch(/cannot donate/);
  });
  it('lists requests with Critical first', async () => {
    await request(app).post('/api/requests').send(bloodReq({ urgency: 'Normal' }));
    await request(app).post('/api/requests').send(bloodReq({ urgency: 'Critical' }));
    const r = await request(app).get('/api/requests').expect(200);
    expect(r.body[0].urgency).toBe('Critical');
  });
  it('stats add up', async () => {
    await request(app).post('/api/requests').send(bloodReq());
    await request(app).post('/api/requests').send(bloodReq());
    await request(app).patch('/api/requests/2/status').send({ status: 'Fulfilled' });
    const s = (await request(app).get('/api/stats').expect(200)).body;
    expect(s).toMatchObject({ totalDonors: 4, availableDonors: 3, totalRequests: 2, fulfilled: 1, pending: 1, livesSaved: 6 });
    expect(s.byGroup['O-']).toEqual({ total: 1, available: 1 });
  });
  it('demo seed loads realistic data', async () => {
    const r = await request(app).post('/api/admin/seed').expect(200);
    expect(r.body).toEqual({ donors: 40, requests: 10 });
    const s = (await request(app).get('/api/stats')).body;
    expect(s.totalDonors).toBe(40);
  });
  it('unknown API route is 404 JSON', async () => { await request(app).get('/api/nope').expect(404); });
});
