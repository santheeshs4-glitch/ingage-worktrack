// Runs every test, a few at the same time, each with its own port and its own empty data.   npm test      npm test -- api      (only names with "api")
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const AT_ONCE = 4, FIRST_PORT = +process.env.TEST_PORT || 3240, SKIP = ['run-all.js', '_client.js', 'ui-flow.js', 'postgres-store.js'], only = process.argv[2] || '';
/* the longest ones first, so the last minute is not spent waiting for one of them */
const SLOW = ['client-meetings.js', 'client-pages.js', 'api-calls.js', 'api-org.js', 'api-records.js'];
const todo = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && !SKIP.includes(f) && f.includes(only)).sort((a, b) => SLOW.includes(b) - SLOW.includes(a)), failed = [], t0 = Date.now();
if (!todo.length) { console.log('No test with "' + only + '" in its name.'); process.exit(1); }
let n = 0, total = 0;
const next = () => { const f = todo.shift(); if (!f) return Promise.resolve(); const t = Date.now(); let out = '';
  return new Promise(done => { const p = spawn(process.execPath, [path.join(__dirname, f), String(FIRST_PORT + 3 * n++)], { stdio: ['ignore', 'pipe', 'pipe'] }); /* some tests use a second port */
    p.stdout.on('data', d => out += d); p.stderr.on('data', d => out += d);
    p.on('close', code => { const k = (out.match(/^\s*PASS/gm) || []).length; total += k; const good = code === 0 && !/^\s*FAIL/m.test(out); if (!good) failed.push(f);
      console.log((good ? '  PASS  ' : '  FAIL  ') + f.padEnd(24) + String(k).padStart(4) + ' checks  ' + ((Date.now() - t) / 1000).toFixed(0) + ' s'); if (!good) console.log(out.split('\n').filter(l => !/^\s*PASS/.test(l)).join('\n').slice(-3000)); done(); }); }).then(next); };
Promise.all(Array.from({ length: AT_ONCE }, next)).then(() => { console.log('\n' + total + ' checks passed' + (failed.length ? ', FAILED: ' + failed.join(', ') : ', nothing failed') + '  (' + ((Date.now() - t0) / 1000).toFixed(0) + ' s)'); process.exit(failed.length ? 1 : 0); });
