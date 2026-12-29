'use strict';
/* Save everything in the Supabase / Postgres database as a folder in ./backups, in the same form as the data folder:  npm run backup
   The folder holds people's details and scrambled passwords: keep it private. */
const fs = require('fs'), path = require('path');
const { ROOT, PG_URL } = require('../src/config');
function saveBackup({ data, files }) {
  const dir = path.join(process.env.BACKUP_DIR || path.join(ROOT, 'backups'), new Date(Date.now() + 330 * 60000).toISOString().slice(0, 19).replace(/[:T]/g, '-'));
  fs.mkdirSync(path.join(dir, 'blobs'), { recursive: true });
  fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify({ ...data, sessions: {} }));
  for (const f of files) { const n = f.id.replace(/[^a-zA-Z0-9_-]/g, ''); fs.writeFileSync(path.join(dir, 'blobs', n), f.b); fs.writeFileSync(path.join(dir, 'blobs', n + '.type'), f.ty); }
  return dir;
}
module.exports = { saveBackup };
if (require.main === module) (async () => {
  if (!PG_URL) throw new Error('Set DATABASE_URL in the .env file first (npm run connect:supabase).');
  const { newPool, readAll } = require('../src/data/stores/postgres'), pool = newPool(PG_URL, 1);
  try { const x = await readAll(pool); if (!x) throw new Error('The database is empty.'); console.log('Saved in ' + saveBackup(x) + ' (' + x.data.state.E.length + ' people, ' + x.files.length + ' photos/files)'); }
  finally { await pool.end(); }
})().catch(e => { console.error('Backup failed: ' + require('../src/data/stores/why').why(e)); process.exitCode = 1; });
