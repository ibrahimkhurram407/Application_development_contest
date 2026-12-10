import crypto from 'node:crypto';
import { httpError } from './lib/status.js';

export const ROLES = ['admin', 'hospital', 'donor'];
const SESSION_DAYS = 7;

export const AUTH_SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','hospital','donor')),
  name TEXT NOT NULL,
  donor_id INTEGER REFERENCES donors(id) ON DELETE CASCADE,
  hospital TEXT, city TEXT, area TEXT, phone TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
`;

export function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  const [, salt, hash] = String(stored).split('$');
  if (!salt || !hash) return false;
  const a = Buffer.from(hash, 'hex');
  const b = crypto.scryptSync(String(password), salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCredentials({ email, password } = {}, { minLength = 6 } = {}) {
  const e = {};
  const v = { email: String(email || '').trim().toLowerCase(), password: String(password || '') };
  if (!EMAIL.test(v.email)) e.email = 'Enter a valid email address';
  if (v.password.length < minLength) e.password = `Password must be at least ${minLength} characters`;
  if (Object.keys(e).length) throw httpError(400, 'Please fix the highlighted fields', e);
  return v;
}

export function createUser(db, { email, password, role, name, donor_id = null, hospital = null, city = null, area = null, phone = null }) {
  if (!ROLES.includes(role)) throw new Error('bad role');
  const r = db.prepare('INSERT INTO users (email, password_hash, role, name, donor_id, hospital, city, area, phone) VALUES (?,?,?,?,?,?,?,?,?)')
    .run(email.toLowerCase(), hashPassword(password), role, name, donor_id, hospital, city, area, phone);
  return Number(r.lastInsertRowid);
}

export function publicUser(u) {
  if (!u) return null;
  const copy = { ...u };
  delete copy.password_hash;
  return copy;
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function sessionStore(db) {
  return {
    create(userId) {
      const token = crypto.randomBytes(32).toString('base64url');
      const exp = new Date(Date.now() + SESSION_DAYS * 86400000).toISOString();
      db.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?,?,?)').run(token, userId, exp);
      return token;
    },
    user(token) {
      if (!token) return null;
      return db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?')
        .get(token, new Date().toISOString()) || null;
    },
    destroy(token) { if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(token); },
  };
}

export function sessionCookie(req, token) {
  const secure = req.secure || req.get('x-forwarded-proto') === 'https';
  const maxAge = token ? SESSION_DAYS * 86400 : 0;
  return `sid=${token || ''}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

/** Attaches req.user from the session cookie (or a Bearer token). */
export function authenticate(sessions) {
  return (req, res, next) => {
    const bearer = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
    req.token = bearer || parseCookies(req.headers.cookie).sid;
    req.user = sessions.user(req.token);
    next();
  };
}

export const requireUser = (req, res, next) => (req.user ? next() : next(httpError(401, 'Please sign in')));
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) return next(httpError(401, 'Please sign in'));
  if (!roles.includes(req.user.role)) return next(httpError(403, `Only ${roles.join(' or ')} accounts can do this`));
  next();
};
