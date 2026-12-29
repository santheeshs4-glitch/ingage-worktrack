// The frontend folder as the browser gets it: one css and one js file, packed and kept by the browser; nothing outside the folder can be read.
const fs = require('fs'), path = require('path'), vm = require('vm'), http = require('http');
const { startServer, ROOT, html, MAIN, CSS } = require('./_client');
const PORT = +process.argv[2] || 3232;
let pass = 0, bad = 0; const ok = (c, m) => { c ? pass++ : bad++; console.log(c ? '  PASS' : '  FAIL', m) };
const raw = (p, enc, method = 'GET') => new Promise((y, n) => http.request({ port: PORT, host: '127.0.0.1', path: p, method, headers: enc ? { 'accept-encoding': enc } : {} }, r => { const b = []; r.on('data', d => b.push(d)); r.on('end', () => y({ s: r.statusCode, h: r.headers, b: Buffer.concat(b) })); }).on('error', n).end());
(async () => {
  console.log('Files');
  const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]), F = path.join(ROOT, 'frontend');
  const have = ['css', 'js'].flatMap(k => walk(path.join(F, k))).map(f => path.relative(F, f).replace(/\\/g, '/')).sort(), listed = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  ok(JSON.stringify(have) === JSON.stringify([...listed].sort()), 'every css and js file is listed once in index.html (' + have.length + ')');
  ok(listed.filter(f => f.endsWith('.js')).every(f => { try { new vm.Script(fs.readFileSync(path.join(F, f), 'utf8')); return true } catch (e) { console.log('   ', f, e.message) } }), 'every js file is complete on its own');
  ok(!/data:image\/png;base64,.{2000}/.test(MAIN + html), 'no large pictures inside the code');
  const srv = await startServer(PORT, fs.mkdtempSync(path.join(require('os').tmpdir(), 'wtfe-')));
  try {
    console.log('Served');
    const page = await raw('/'), t = page.b.toString(), js = t.match(/<script src="(\/app-[a-f0-9]+\.js)"/), css = t.match(/href="(\/app-[a-f0-9]+\.css)"/);
    ok(page.s === 200 && js && css && !/src="js\/|href="css\//.test(t), 'the page loads one js and one css file');
    ok(/script-src 'self'/.test(page.h['content-security-policy']) && page.h['cache-control'] === 'no-cache' && page.h['x-frame-options'] === 'DENY', 'the page has its security headers and is always checked for changes');
    const a = await raw(js[1]), z = await raw(js[1], 'gzip, br'), c = await raw(css[1], 'br');
    ok(a.s === 200 && /javascript/.test(a.h['content-type']) && a.b.length >= MAIN.length && !a.h['content-encoding'], 'js in one piece, also for a browser without packing');
    ok(z.h['content-encoding'] === 'br' && z.b.length < a.b.length / 3 && require('zlib').brotliDecompressSync(z.b).equals(a.b), 'js is packed: ' + Math.round(a.b.length / 1024) + ' KB sent as ' + Math.round(z.b.length / 1024) + ' KB');
    ok(c.s === 200 && /css/.test(c.h['content-type']) && require('zlib').brotliDecompressSync(c.b).toString() === CSS, 'css is complete');
    ok(/immutable/.test(z.h['cache-control']) && z.h['vary'] === 'Accept-Encoding', 'the browser keeps js and css until they change');
    const logo = await raw('/images/logo.png'); ok(logo.s === 200 && logo.h['content-type'] === 'image/png' && logo.b.length > 1000, 'the logo is its own picture file');
    for (const u of ['/js/core/../../../backend/server.js', '/images/..%2f..%2fpackage.json', '/images/../../.env', '/images/%2e%2e/index.html', '/backend/server.js', '/package.json', '/app-0000000000000000.js', '/__proto__', '/constructor']) { const r = await raw(u); ok(r.s === 404 || r.s === 403 || r.s === 400, 'not readable: ' + u) }
    const h = await raw('/api/health'); ok(h.s === 200 && JSON.parse(h.b).ok, 'the api answers next to it');
  } finally { srv.kill() }
  console.log('\n' + pass + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
