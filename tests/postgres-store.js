'use strict';
/* Supabase / Postgres storage: restart, two servers at once, import and backup. Needs a local test Postgres:
   TEST_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:5432/postgres node tests/postgres-store.js 3230   (makes and removes its own wt_test_… schema) */
const URI = process.env.TEST_DATABASE_URL; if (!URI) { console.log('0 passed, 0 failed (skipped: TEST_DATABASE_URL is not set)'); process.exit(0); }
const { spawn, spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), { isDeepStrictEqual } = require('util'), { Client } = require('pg');
const ROOT = path.join(__dirname, '..'), PORT = +process.argv[2] || 3230, DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'wtpg-')), SCHEMA = 'wt_test_' + path.basename(DATA).replace(/\W/g, '_').toLowerCase();
let pass = 0, bad = 0; const ok = (c, m) => { if (c) pass++; else { bad++; console.log('FAIL', m); } }, sleep = n => new Promise(r => setTimeout(r, n));
const env = x => Object.assign({}, process.env, { WT_TEST: '1', WT_ALLOW_DEFAULT_PW: '1', DATA_DIR: DATA, BACKUP_DIR: path.join(DATA, 'bk') }, x);
async function up(port) { const s = spawn('node', [path.join(ROOT, 'backend', 'server.js')], { env: env({ PORT: port }), stdio: 'pipe' }); let out = ''; s.stdout.on('data', d => out += d); s.stderr.on('data', d => out += d);
  for (let i = 0; i < 150; i++) { try { const r = await fetch(`http://127.0.0.1:${port}/api/health`); if (r.ok) { s.kind = (await r.json()).storage; break; } } catch (e) {} await sleep(100); } s.log = () => out; return s; }
const down = s => new Promise(r => { s.on('exit', r); s.kill(); });
async function user(port, u, p) { const base = `http://127.0.0.1:${port}/api`, h = { 'Content-Type': 'application/json', 'X-Requested-With': 'wt' };
  const r = await fetch(base + '/login', { method: 'POST', headers: h, body: JSON.stringify({ u, p }) }); h.Cookie = (r.headers.get('set-cookie') || '').split(';')[0];
  return { status: r.status, state: async () => (await fetch(base + '/state', { headers: h })).json(), post: async (a, b) => { const x = await fetch(base + a, { method: 'POST', headers: h, body: JSON.stringify(b) }); return { status: x.status, j: await x.json() }; } }; }
const add = (id, n) => ({ patch: { H: { up: [{ id: 880000 + n, d: '2031-02-' + String(n).padStart(2, '0'), n: 'Test ' + id, t: 'Festival' }] } } });
(async () => {
  const c = new Client({ connectionString: URI, options: '-c search_path=' + SCHEMA }); await c.connect(); let a, b;
  const stored = async () => (await c.query("select data from wt_store where k = 'db'")).rows[0].data;
  try {
    [a, b] = await Promise.all([up(PORT), up(PORT + 1)]); ok(a.kind === 'postgres' && b.kind === 'postgres', 'two servers start together on an empty database');
    const x = await user(PORT, 'hr', 'hr123'), y = await user(PORT + 1, 'hr', 'hr123'); ok(x.status === 200 && y.status === 200, 'sign in on both servers');
    const before = (await x.state()).state.H.length, first = await x.post('/sync', add('t0', 1)); ok(first.status === 200 && !first.j.msgs.length, 'a holiday can be saved ' + JSON.stringify(first.j.msgs));
    ok((await stored()).state.H.some(h => h.n === 'Test t0'), 'it is in the database'); ok((await y.state()).state.H.length === before + 1, 'the other server sees it at once');
    const rs = await Promise.all(Array.from({ length: 20 }, (_, i) => (i % 2 ? x : y).post('/sync', add('p' + i, i + 2)))); ok(rs.every(r => r.status === 200 && !r.j.msgs.length), '20 saves at the same time on two servers are accepted ' + rs.map(r => r.status));
    ok((await stored()).state.H.filter(h => /^Test p/.test(h.n)).length === 20, 'none of the 20 saves is lost');
    ok(isDeepStrictEqual((await x.state()).state, (await y.state()).state), 'both servers show the same data') /* the order of the fields may differ */;
    ok(!JSON.stringify((await stored()).auth).includes('hr123'), 'passwords are stored scrambled');
    ok((await c.query('select bool_and(relrowsecurity) as r from pg_class where relnamespace = $1::regnamespace and relkind = $2', [SCHEMA, 'r'])).rows[0].r, 'row level security is on for every table');
    /* the database drops its connections (Supabase does this when it restarts) */
    await c.query("select pg_terminate_backend(pid) from pg_stat_activity where pid <> pg_backend_pid() and backend_type = 'client backend' and query like '%wt_%' or query = 'COMMIT' and pid <> pg_backend_pid()"); await sleep(300);
    const again = [(await x.state()).state, (await x.state()).state]; ok(a.exitCode === null && again[1] && again[1].H.length === before + 21, 'the server goes on after lost connections');
    const s4 = (await x.state()).state; await down(a); await down(b); a = await up(PORT); b = null;
    const s3 = (await x.state()).state; ok(s3 && isDeepStrictEqual(s3, s4), 'after a restart the data is the same and you are still signed in'); await down(a); a = null;
    const run = (f, ...z) => spawnSync('node', [path.join(ROOT, 'backend', 'scripts', f), ...z], { env: env(), encoding: 'utf8' });
    let r = run('backup.js'); ok(r.status === 0, 'backup works ' + r.stderr); const bk = path.join(DATA, 'bk', fs.readdirSync(path.join(DATA, 'bk'))[0]);
    const D = JSON.parse(fs.readFileSync(path.join(bk, 'db.json'))); ok(D.state.H.length === before + 21, 'the backup holds everything');
    D.state.H = D.state.H.filter(h => !/^Test p/.test(h.n)); fs.mkdirSync(path.join(DATA, 'blobs'), { recursive: true }); fs.writeFileSync(path.join(DATA, 'blobs', 'photo-1'), 'x'); fs.writeFileSync(path.join(DATA, 'blobs', 'photo-1.type'), 'image/png'); fs.writeFileSync(path.join(DATA, 'db.json'), JSON.stringify(D));
    r = run('import-to-supabase.js'); ok(r.status === 1 && /already has data/.test(r.stderr), 'the import does not overwrite existing data by itself'); ok((await stored()).state.H.length === before + 21, 'and nothing changed');
    await sleep(1100); r = run('import-to-supabase.js', '--replace'); ok(r.status === 0, 'the import works with --replace ' + r.stderr);
    ok((await stored()).state.H.length === before + 1 && (await c.query('select 1 from wt_blobs')).rows.length === 1, 'the imported data and photo are in the database'); ok(fs.readdirSync(path.join(DATA, 'bk')).length === 2, 'the replaced data was backed up first');
  } catch (e) { bad++; console.log('FAIL', e.stack, a && a.log(), b && b.log()); }
  finally { if (a) a.kill(); if (b) b.kill(); await sleep(300); await c.query('drop schema if exists ' + SCHEMA + ' cascade'); await c.end(); fs.rmSync(DATA, { recursive: true, force: true }); }
  console.log(pass + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
