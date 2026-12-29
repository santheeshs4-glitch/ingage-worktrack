'use strict';
/* Supabase / Postgres storage. One row of wt_store holds the data; wt_blobs the photos and files; wt_seen who is online.
   A request that changes things locks the row, so two saves never overwrite each other. */
const { state } = require('../state'), { seed, prepare, normalize } = require('../seed'), { migrate } = require('../files'), { seen, autoAway, PRES_TTL } = require('../../services/presence');
const { PG_URL, PG_SCHEMA } = require('../../config'), { capture, fail } = require('./capture');
let pool = null, pgc = null, rev = -1, seenRow = {}, pq = Promise.resolve();
const DDL = (PG_SCHEMA ? 'create schema if not exists ' + PG_SCHEMA + ';\n' : '') + `create table if not exists wt_store (k text primary key, rev bigint not null, data jsonb not null, at timestamptz not null default now());
create table if not exists wt_blobs (kind text not null, k text not null, ty text not null, data bytea not null, primary key (kind, k));
create table if not exists wt_seen (id int primary key, t bigint not null default 0, away boolean not null default false);
alter table wt_store enable row level security; alter table wt_blobs enable row level security; alter table wt_seen enable row level security;`;
const PUT_BLOB = 'insert into wt_blobs (kind, k, ty, data) values ($1, $2, $3, $4) on conflict (kind, k) do update set ty = excluded.ty, data = excluded.data';

function newPool(address, max) {
  const { Pool } = require('pg'), url = address.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, ''), local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const p = new Pool({ connectionString: url, max, idleTimeoutMillis: 10000, connectionTimeoutMillis: 12000, ssl: local ? false : { rejectUnauthorized: false }, ...(PG_SCHEMA ? { options: '-c search_path=' + PG_SCHEMA } : {}) });
  p.on('error', e => console.error('database', e.message)); /* a resting connection was closed by the database: the next request opens a new one */
  return p;
}
async function tables(p) { try { await p.query(DDL); } catch (e) { await new Promise(r => setTimeout(r, 300)); await p.query(DDL); } } /* two cold starts at once can clash on "create table" */
async function connect() {
  if (pool) return;
  const p = newPool(PG_URL, 3);
  try {
    await tables(p);
    if (!(await p.query("select 1 from wt_store where k = 'db'")).rows.length) {
      seed(); prepare(); await p.query("insert into wt_store (k, rev, data) values ('db', 1, $1) on conflict (k) do nothing", [JSON.stringify(state.DB)]);
      console.log('  New database: first login admin / admin123');
    }
  } catch (e) { p.end().catch(() => {}); throw e; }
  pool = p;
}
async function fresh(write) {
  const r = await pgc.query("select rev, case when rev <> $1 then data end as data from wt_store where k = 'db'" + (write ? ' for update' : ''), [rev]);
  state.dirty = false; rev = +r.rows[0].rev;
  if (r.rows[0].data) { state.DB = r.rows[0].data; normalize(); await migrate(); } /* migrate: data copied in from an older db.json */
}
async function commitData() {
  if (!state.dirty) return;
  const u = await pgc.query("update wt_store set data = $1, rev = rev + 1, at = now() where k = 'db' and rev = $2 returning rev", [JSON.stringify(state.DB), rev]);
  rev = u.rows.length ? +u.rows[0].rev : -1; /* -1: a read that tidied up lost to a save made meanwhile; the save wins and we reload next time */
}
const inTurn = f => { const r = pq.then(f); pq = r.catch(() => {}); return r; }; /* one request at a time per server copy */
/* everything f does is stored together, or not at all */
async function work(write, f) {
  await connect(); const c = await pool.connect(); let broken; const lost = e => { broken = e; }; c.on('error', lost); pgc = c;
  try { await c.query('begin'); await fresh(write); await f(c); await commitData(); await c.query('commit'); }
  catch (e) { rev = -1; try { await c.query('rollback'); } catch (x) { broken = broken || x; } throw e; }
  finally { pgc = null; c.removeListener('error', lost); c.release(broken); }
}
async function request(req, res, handler) {
  const out = capture(); let begun = false;
  try {
    await work(req.method !== 'GET', async c => {
      begun = true;
      Object.keys(seen).forEach(k => delete seen[k]); Object.keys(autoAway).forEach(k => delete autoAway[k]); seenRow = {};
      (await c.query('select id, t, away from wt_seen')).rows.forEach(x => { seen[x.id] = +x.t; if (x.away) autoAway[x.id] = 1; seenRow[x.id] = { t: +x.t, a: x.away }; });
      await handler(req, out.res);
      await Promise.race([out.done, new Promise(r => setTimeout(r, 15000).unref())]);
      for (const id of Object.keys(seen)) { const o = seenRow[id], a = !!autoAway[id]; if (!o || seen[id] - o.t > Math.min(10000, PRES_TTL / 3) || o.a !== a) await c.query('insert into wt_seen (id, t, away) values ($1, $2, $3) on conflict (id) do update set t = greatest(wt_seen.t, excluded.t), away = excluded.away', [+id, seen[id], a]); }
    });
  } catch (e) {
    console.error('database', begun ? e : e.message);
    return begun ? fail(res, 500, { error: 'Could not save. Please try again.' }) : fail(res, 503, { error: 'The database is not reachable right now. Please try again in a minute.' });
  }
  out.flush(res);
}
const q = (sql, args) => (pgc || pool).query(sql, args);
/* all data and files, for a backup; null when the database is empty */
async function readAll(p) {
  const r = await p.query("select data from wt_store where k = 'db'"); if (!r.rows.length) return null;
  const list = (await p.query('select kind, k from wt_blobs order by kind, k')).rows, files = [];
  for (const x of list) { const b = (await p.query('select ty, data from wt_blobs where kind = $1 and k = $2', [x.kind, x.k])).rows[0]; if (b) files.push({ id: x.kind + '-' + x.k, ty: b.ty, b: b.data }); }
  return { data: r.rows[0].data, files };
}

module.exports = { newPool, tables, readAll, PUT_BLOB,
  run: (req, res, handler) => inTurn(() => request(req, res, handler)),
  start: () => inTurn(() => work(true, async () => {})), /* opens the database and reads the data once */
  close: async () => { const p = pool; pool = null; if (p) await p.end(); },
  blobGet: async (kind, k) => { const r = await q('select ty, data from wt_blobs where kind = $1 and k = $2', [kind, k]); return r.rows[0] ? { ty: r.rows[0].ty, b: r.rows[0].data } : null; },
  blobPut: (kind, k, ty, b) => q(PUT_BLOB, [kind, k, ty, b]),
  blobDel: (kind, k) => q('delete from wt_blobs where kind = $1 and k = $2', [kind, k]) };
