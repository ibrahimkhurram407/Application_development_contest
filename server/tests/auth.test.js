import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { openDb } from '../db.js';
import { createUser, hashPassword, verifyPassword } from '../auth.js';
import { seed } from '../seed.js';

let app; let db;
const login = async (email, password) => {
  const agent = request.agent(app);
  await agent.post('/api/auth/login').send({ email, password }).expect(200);
  return agent;
};
const bloodReq = { blood_group: 'A+', units: 1, hospital: 'Anything', city: 'Lahore', area: 'Gulberg', urgency: 'High', contact: '03214445566' };

beforeEach(() => {
  db = openDb(':memory:');
  app = createApp({ db });
  seed(db); // creates demo accounts too
});

describe('passwords', () => {
  it('hashes with a random salt and verifies', () => {
    const a = hashPassword('pa55word'); const b = hashPassword('pa55word');
    expect(a).not.toBe(b);
    expect(verifyPassword('pa55word', a)).toBe(true);
    expect(verifyPassword('wrong', a)).toBe(false);
    expect(verifyPassword('x', 'garbage')).toBe(false);
  });
});

describe('sessions', () => {
  it('blocks the API when signed out, but health/meta stay public', async () => {
    await request(app).get('/api/donors').expect(401);
    await request(app).get('/api/stats').expect(401);
    await request(app).get('/api/events').expect(401);
    await request(app).get('/api/health').expect(200);
    await request(app).get('/api/meta').expect(200);
  });
  it('rejects a wrong password', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'admin@lifeline.pk', password: 'nope' }).expect(401);
    expect(r.body.error).toMatch(/Wrong/);
  });
  it('logs in with an httpOnly cookie, reports me, logs out', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'ADMIN@lifeline.pk', password: 'admin123' }).expect(200);
    expect(r.headers['set-cookie'][0]).toMatch(/sid=.+HttpOnly/);
    expect(r.body.user).toMatchObject({ role: 'admin' });
    expect(r.body.user.password_hash).toBeUndefined();
    const a = await login('admin@lifeline.pk', 'admin123');
    expect((await a.get('/api/auth/me')).body.user.role).toBe('admin');
    await a.post('/api/auth/logout').expect(200);
    expect((await a.get('/api/auth/me')).body.user).toBeNull();
    await a.get('/api/donors').expect(401);
  });
});

describe('sign up', () => {
  it('registers a donor account with a donor profile and signs in', async () => {
    const a = request.agent(app);
    const r = await a.post('/api/auth/register/donor').send({ email: 'new@donor.pk', password: 'secret1', name: 'New Donor', phone: '03009998877', blood_group: 'B-', city: 'Lahore', area: 'DHA' }).expect(201);
    expect(r.body.user).toMatchObject({ role: 'donor' });
    expect(r.body.user.donor).toMatchObject({ blood_group: 'B-', eligible: true });
    await a.get('/api/stats').expect(200);
  });
  it('validates sign-up fields and duplicate emails', async () => {
    const bad = await request(app).post('/api/auth/register/donor').send({ email: 'x', password: '1' }).expect(400);
    expect(Object.keys(bad.body.fields)).toEqual(expect.arrayContaining(['email', 'password']));
    await request(app).post('/api/auth/register/hospital').send({ email: 'admin@lifeline.pk', password: 'secret1', hospital: 'X Hospital', name: 'Dr X', city: 'Lahore', phone: '03001112233' }).expect(409);
  });
  it('registers a hospital account', async () => {
    const r = await request(app).post('/api/auth/register/hospital').send({ email: 'h@h.pk', password: 'secret1', hospital: 'City Hospital', name: 'Dr Sara', city: 'Lahore', area: 'DHA', phone: '03001112233' }).expect(201);
    expect(r.body.user).toMatchObject({ role: 'hospital', hospital: 'City Hospital' });
  });
});

describe('role permissions', () => {
  it('donors cannot post requests, seed, or delete donors', async () => {
    const d = await login('donor@lifeline.pk', 'donor123');
    await d.post('/api/requests').send(bloodReq).expect(403);
    await d.post('/api/admin/seed').expect(403);
    await d.delete('/api/donors/2').expect(403);
  });
  it('a donor can edit only their own profile', async () => {
    const d = await login('donor@lifeline.pk', 'donor123');
    const me = (await d.get('/api/auth/me')).body.user;
    await d.patch(`/api/donors/${me.donor_id}/availability`).send({ available: false }).expect(200);
    const other = me.donor_id === 1 ? 2 : 1;
    await d.patch(`/api/donors/${other}/availability`).send({ available: false }).expect(403);
  });
  it('hospital requests are stamped with their own hospital name', async () => {
    const h = await login('services@lifeline.pk', 'hospital123');
    const r = await h.post('/api/requests').send(bloodReq).expect(201);
    expect(r.body.hospital).toBe('Services Hospital');
  });
  it('only the posting hospital or admin can change status', async () => {
    const h = await login('services@lifeline.pk', 'hospital123');
    const r = (await h.post('/api/requests').send(bloodReq)).body;
    const other = await login('mayo@lifeline.pk', 'hospital123');
    await other.patch(`/api/requests/${r.id}/status`).send({ status: 'Cancelled' }).expect(403);
    await h.patch(`/api/requests/${r.id}/status`).send({ status: 'Cancelled' }).expect(200);
  });
  it('a donor responds for themselves only, and the response moves status', async () => {
    const h = await login('services@lifeline.pk', 'hospital123');
    const r = (await h.post('/api/requests').send({ ...bloodReq, blood_group: 'AB+' })).body; // anyone can give to AB+
    const d = await login('donor@lifeline.pk', 'donor123');
    await d.post(`/api/requests/${r.id}/responses`).send({ donorId: 99999, response: 'accepted' }).expect(403);
    const ok = await d.post(`/api/requests/${r.id}/responses`).send({ response: 'accepted' }).expect(201);
    expect(ok.body.request.status).toBe('Donor Found');
  });
  it('repeating the same reply changes nothing and is flagged unchanged', async () => {
    const h = await login('services@lifeline.pk', 'hospital123');
    const r = (await h.post('/api/requests').send({ ...bloodReq, blood_group: 'AB+' })).body;
    const d = await login('donor@lifeline.pk', 'donor123');
    await d.post(`/api/requests/${r.id}/responses`).send({ response: 'accepted' }).expect(201);
    const again = await d.post(`/api/requests/${r.id}/responses`).send({ response: 'accepted' }).expect(200);
    expect(again.body.unchanged).toBe(true);
    const same = await h.patch(`/api/requests/${r.id}/status`).send({ status: 'Donor Found' }).expect(200);
    expect(same.body.status).toBe('Donor Found');
  });
  it('CSV exports: admin gets everything, hospital only its own requests, donors are refused', async () => {
    const a = await login('admin@lifeline.pk', 'admin123');
    const donors = await a.get('/api/export/donors.csv').expect(200).expect('Content-Type', /text\/csv/);
    expect(donors.headers['content-disposition']).toMatch(/attachment; filename="lifeline-donors-/);
    const lines = donors.text.replace(/^\uFEFF/, '').trim().split('\r\n');
    expect(lines[0]).toBe('ID,Name,Phone,Blood group,City,Area,Last donation,Donations,Available,Eligible now,Days until eligible,Registered at');
    expect(lines).toHaveLength(41);
    const all = (await a.get('/api/export/requests.csv')).text.trim().split('\r\n');
    expect(all).toHaveLength(11);
    const h = await login('services@lifeline.pk', 'hospital123');
    const mine = (await h.get('/api/export/requests.csv')).text.trim().split('\r\n').slice(1);
    expect(mine.length).toBeGreaterThan(0);
    expect(mine.every((l) => l.includes('Services Hospital'))).toBe(true);
    await h.get('/api/export/responses.csv').expect(200);
    const d = await login('donor@lifeline.pk', 'donor123');
    await d.get('/api/export/donors.csv').expect(403);
  });
  it('reseeding keeps staff accounts signed in', async () => {
    const a = await login('admin@lifeline.pk', 'admin123');
    await a.post('/api/admin/seed').expect(200);
    await a.get('/api/stats').expect(200);
    createUser; // imported for completeness
  });
});
