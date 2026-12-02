import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import db from './db.js';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), 'migrations');
db.exec("CREATE TABLE IF NOT EXISTS schema_migrations(name TEXT PRIMARY KEY, applied_at TEXT DEFAULT (datetime('now')))");
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
  if (db.prepare('SELECT 1 FROM schema_migrations WHERE name=?').get(f)) continue;
  db.transaction(() => {
    db.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
    db.prepare('INSERT INTO schema_migrations(name) VALUES(?)').run(f);
  })();
  console.log('Migration хэрэгжлээ:', f);
}
console.log('Өгөгдлийн сан бэлэн.');
