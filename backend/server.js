'use strict';
/* Work Tracker – start here:  npm install, then  npm start  (in the main folder)
   Data is kept in Supabase / Postgres when DATABASE_URL is set (in .env or the environment), otherwise in data/db.json. */
const { PORT, HOST, KIND, LIVE, EXTERNAL, DEMO, DB_FILE } = require('./src/config');
const app = require('./src/app'), store = require('./src/data/stores'), { S } = require('./src/data/state'), { save } = require('./src/data/persist'), { migrate } = require('./src/data/files'), { why } = require('./src/data/stores/why');
const { bcast, pushPres } = require('./src/services/presence'), { sweepCalls } = require('./src/services/housekeeping');
module.exports = app; /* Vercel uses this (api/index.js) */

if (require.main === module) (async () => {
  if (KIND === 'postgres') { try { await store.start(); } catch (e) { console.error('\n  Could not open the database.\n  ' + why(e) + '\n'); process.exit(1); } }
  if (!EXTERNAL) await migrate();
  const server = app.listen(PORT, HOST);
  server.on('error', e => {
    if (e.code === 'EADDRINUSE') console.error('\n  Port ' + PORT + ' is already in use. Stop the other server, or run with another port, e.g.  PORT=3001 in .env\n');
    else console.error(e);
    process.exit(1);
  });
  server.on('listening', () => {
    console.log('\n  Work Tracker is running →  http://localhost:' + PORT);
    if (KIND === 'postgres') return console.log('  Data is saved in the Supabase / Postgres database\n');
    if (S().E.length <= 22) console.log('  First login:  admin / admin123   (you will be asked to change it)' + (DEMO ? '\n  Demo users:   manager, program, lead, emp, hr, ceo  (passwords: manager123, program123, lead123, emp123, hr123, ceo123)' : ''));
    console.log('  Supabase is NOT connected yet. Until then data is saved in ' + DB_FILE + '\n  To connect:  npm run connect:supabase\n');
  });
  const bye = async () => { try { if (!EXTERNAL) save(true); else await Promise.race([store.close(), new Promise(r => setTimeout(r, 5000))]); } catch (e) {} process.exit(0); };
  process.on('SIGINT', bye); process.on('SIGTERM', bye);
  if (LIVE) {
    const TICK = +process.env.TICK_MS || 60000, nextTick = () => TICK === 60000 ? 60000 - (Date.now() % 60000) + 20 : TICK;
    setTimeout(function tk() { bcast('tick', Date.now()); setTimeout(tk, nextTick()); }, nextTick());
    setInterval(() => { bcast('ping', ''); sweepCalls(); }, 15000);
    setInterval(() => pushPres(), 5000);
  }
})();
