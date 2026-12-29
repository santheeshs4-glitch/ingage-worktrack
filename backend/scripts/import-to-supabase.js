'use strict';
/* Copy the data of this computer (data/db.json, photos and files) into Supabase / Postgres. The data folder is only read, never changed.
   Connect first (npm run connect:supabase), then run once:  npm run import:supabase
   It refuses to replace data that is already in the database unless you add  -- --replace  (a backup of the old data is made first). */
const fs = require('fs'), path = require('path');
const { PG_URL, DATA, DB_FILE } = require('../src/config');

(async () => {
  if (!PG_URL) throw new Error('Set DATABASE_URL in the .env file first (npm run connect:supabase).');
  if (!fs.existsSync(DB_FILE)) throw new Error('No data found at ' + DB_FILE);
  const { newPool, tables, readAll, PUT_BLOB } = require('../src/data/stores/postgres'), { saveBackup } = require('./backup');
  const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')), BLOBS = path.join(DATA, 'blobs'); db.sessions = {}; /* everyone signs in again */
  const pool = newPool(PG_URL, 1);
  try {
    await tables(pool);
    const old = await readAll(pool);
    if (old && !process.argv.includes('--replace')) throw new Error('the database already has data (' + old.data.state.E.length + ' people). To overwrite it with the data of this computer:  npm run import:supabase -- --replace');
    if (old) console.log('The data that was in the database is saved in ' + saveBackup(old));
    const c = await pool.connect(); let nb = 0;
    try {
      await c.query('begin');
      const cur = await c.query("select rev from wt_store where k = 'db' for update");
      if (cur.rows.length && !old) throw new Error('someone else has just put data in the database. Nothing was changed.');
      await c.query('delete from wt_blobs'); await c.query('delete from wt_seen');
      if (fs.existsSync(BLOBS)) for (const f of fs.readdirSync(BLOBS)) {
        if (f.endsWith('.type')) continue; const m = /^(photo|file)-(.+)$/.exec(f); if (!m) continue;
        await c.query(PUT_BLOB, [m[1], m[2], fs.readFileSync(path.join(BLOBS, f + '.type'), 'utf8'), fs.readFileSync(path.join(BLOBS, f))]); nb++;
      }
      /* photos and files still inside db.json are moved out by the server the first time it reads the data */
      await c.query("insert into wt_store (k, rev, data) values ('db', 1, $1) on conflict (k) do update set data = excluded.data, rev = wt_store.rev + 1, at = now()", [JSON.stringify(db)]);
      await c.query('commit');
    } catch (e) { await c.query('rollback').catch(() => {}); throw e; } finally { c.release(); }
    console.log('Copied to the database: ' + db.state.E.length + ' people, ' + db.state.T.length + ' tasks, ' + db.state.C.length + ' chats and ' + nb + ' photos/files.\nEveryone signs in again; passwords are the ones used on this computer.');
  } finally { await pool.end(); }
})().catch(e => { console.error('Import failed: ' + require('../src/data/stores/why').why(e)); process.exitCode = 1; });
