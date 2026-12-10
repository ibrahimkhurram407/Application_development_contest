import { openDb } from './db.js';
import { seed } from './seed.js';
console.log(seed(openDb()));
