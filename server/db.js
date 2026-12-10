import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { AUTH_SCHEMA } from './auth.js';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS donors (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL, phone TEXT NOT NULL UNIQUE, blood_group TEXT NOT NULL,
  city TEXT NOT NULL, area TEXT, lat REAL, lng REAL,
  last_donation_date TEXT, donation_count INTEGER NOT NULL DEFAULT 0,
  available INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  blood_group TEXT NOT NULL, units INTEGER NOT NULL, hospital TEXT NOT NULL,
  city TEXT NOT NULL, area TEXT, lat REAL, lng REAL,
  urgency TEXT NOT NULL, contact TEXT NOT NULL, note TEXT,
  status TEXT NOT NULL DEFAULT 'Open',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS responses (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id INTEGER NOT NULL REFERENCES requests(id) ON DELETE CASCADE,
  donor_id INTEGER NOT NULL REFERENCES donors(id) ON DELETE CASCADE,
  response TEXT NOT NULL CHECK (response IN ('accepted','declined')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (request_id, donor_id)
);
CREATE INDEX IF NOT EXISTS idx_donors_group ON donors(blood_group, city);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status);
`;

export function openDb(file = process.env.DB_FILE || 'data/lifeline.db') {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  db.exec(AUTH_SCHEMA);
  // migration: who created a request
  if (!db.prepare('PRAGMA table_info(requests)').all().some((c) => c.name === 'created_by')) {
    db.exec('ALTER TABLE requests ADD COLUMN created_by INTEGER REFERENCES users(id) ON DELETE SET NULL');
  }
  return db;
}
