import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { openDb } from './db.js';
import { seed, ensureDemoAccounts } from './seed.js';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const db = openDb(process.env.DB_FILE || path.join(root, 'data/lifeline.db'));
if (db.prepare('SELECT COUNT(*) n FROM donors').get().n === 0) seed(db);
else ensureDemoAccounts(db);
const app = createApp({ db, staticDir: path.join(root, 'dist') });
const port = Number(process.env.PORT || 3000);
app.listen(port, '127.0.0.1', () => console.log(`Lifeline running on http://127.0.0.1:${port}`));
