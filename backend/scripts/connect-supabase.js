'use strict';
/* Connects the Work Tracker to Supabase:  npm run connect:supabase
   Asks for the address and the password (which is not shown), tries them, and saves them in .env only when they work. Nothing in the database is changed.
   With the project ID and region only the password is asked for:  npm run connect:supabase -- <project-id> <region> */
const fs = require('fs'), path = require('path'), readline = require('readline'), { Writable } = require('stream');
const { newPool } = require('../src/data/stores/postgres'), { why } = require('../src/data/stores/why');
const ENV = path.join(__dirname, '..', '..', '.env');

const say = m => Object.assign(new Error(m), { own: true });
let hide = false; const out = new Writable({ write(b, enc, cb) { if (!hide) process.stdout.write(b, enc); cb(); } });
const rl = readline.createInterface({ input: process.stdin, output: out, terminal: !!process.stdin.isTTY }), lines = rl[Symbol.asyncIterator]();
async function ask(q, secret) { if (secret) { process.stdout.write(q); rl.setPrompt(''); hide = true; } else { rl.setPrompt(q); rl.prompt(); } const { value, done } = await lines.next(); hide = false; if (secret) process.stdout.write('\n'); if (done) throw say('Stopped.'); return value.trim(); }

(async () => {
  const [ref, region] = process.argv.slice(2); let user, hosts, rest = '/postgres';
  if (ref) {
    if (!/^[a-z0-9]{20}$/.test(ref) || !/^[a-z]{2}-[a-z]+-\d$/.test(region || '')) throw say('Give the project ID and the region, both from Supabase > Project Settings > General.');
    user = 'postgres.' + ref; hosts = ['aws-1-', 'aws-0-'].map(p => p + region + '.pooler.supabase.com:6543'); /* which of the two depends on the project */
    console.log('\n  Supabase project: ' + ref + '\n  Only the DATABASE password is needed (not your email, not your Supabase login, not an sb_ key).\n');
  } else {
  console.log('\n  In Supabase: open the project > Connect > Transaction pooler > copy the address\n  (leave [YOUR-PASSWORD] in it as it is; the password is asked for next).\n');
  const text = (await ask('  Paste the address, then Enter: ')).replace(/^(DATABASE_URL=)?["']?|["']$/g, '');
  const m = /^postgres(?:ql)?:\/\/([^:@/\s]+)(?::.*)?@([\w.-]+(?::\d+)?)\/([^\s?]*)(\?\S*)?$/.exec(text);
  if (!m) throw say('That is not a Supabase address. It looks like  postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-region.pooler.supabase.com:6543/postgres');
  user = m[1]; hosts = [m[2]]; rest = '/' + (m[3] || 'postgres') + (m[4] || '');
  }
  const pw = await ask('  Database password (not shown while typing), then Enter: ', true); if (!pw) throw say('No password was typed.');
  console.log('  Trying to connect …');
  let people = 0, url;
  for (const [i, host] of hosts.entries()) {
  url = 'postgresql://' + user + ':' + encodeURIComponent(pw) + '@' + host + rest; const pool = newPool(url, 1);
  try {
    await pool.query('select 1');
    if ((await pool.query("select to_regclass('wt_store') as t")).rows[0].t) { const r = await pool.query("select jsonb_array_length(data->'state'->'E') as n from wt_store where k = 'db'"); people = r.rows.length ? +r.rows[0].n : 0; }
    break;
  } catch (e) { if (i === hosts.length - 1 || !/tenant|user not found|ENOTFOUND/i.test(e.message)) throw e; } finally { await pool.end().catch(() => {}); }
  }
  const old = fs.existsSync(ENV) ? fs.readFileSync(ENV, 'utf8') : '', line = 'DATABASE_URL=' + url;
  fs.writeFileSync(ENV, /^DATABASE_URL=.*$/m.test(old) ? old.replace(/^DATABASE_URL=.*$/m, () => line) : line + '\n' + old);
  console.log('  Connected, and saved in .env.\n');
  console.log(people ? '  This database already has data (' + people + ' people). The Work Tracker will use it as it is:  npm start\n'
    : '  The database is empty. To copy the data of this computer into it, stop the server and run:  npm run import:supabase\n  To begin with new data instead:  npm start\n');
  process.exit(0);
})().catch(e => { console.error('\n  Not saved. ' + (e.own ? e.message : why(e)) + '\n'); process.exit(1); });
