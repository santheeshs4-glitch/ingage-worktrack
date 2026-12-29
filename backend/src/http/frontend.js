'use strict';
/* Serves the frontend folder. index.html lists its css and js files one by one; here they are joined into one css and one js file, named after
   their content, so a browser downloads them once and then only after a change. A changed file is picked up at the next page load. */
const fs = require('fs'), path = require('path'), crypto = require('crypto'), zlib = require('zlib'), express = require('express');
const { FRONTEND, SOUNDS, SOUND_TYPES } = require('../config'), { SEC, CSP } = require('./respond');
const TYPE = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8' }, TAG = { css: /[ \t]*<link rel="stylesheet" href="(css\/[\w./-]+)">\r?\n?/g, js: /[ \t]*<script src="(js\/[\w./-]+)"><\/script>\r?\n?/g };
const FOREVER = 'public, max-age=31536000, immutable';
let built = null, checked = 0;

const stamp = files => files.map(f => { const s = fs.statSync(path.join(FRONTEND, f)); return s.mtimeMs + ':' + s.size; }).join();
function build() {
  if (built && (Date.now() - checked < 1000 || stamp(built.files) === built.stamp)) { checked = Date.now(); return built; }
  let html = fs.readFileSync(path.join(FRONTEND, 'index.html'), 'utf8'); const files = ['index.html'], out = {};
  for (const kind of ['css', 'js']) {
    const list = [...html.matchAll(TAG[kind])].map(m => m[1]); files.push(...list);
    const text = Buffer.from(list.map(f => fs.readFileSync(path.join(FRONTEND, f), 'utf8')).join(kind === 'js' ? '\n;' : '\n')), name = 'app-' + crypto.createHash('sha256').update(text).digest('hex').slice(0, 16) + '.' + kind;
    out[name] = { type: TYPE[kind], text, br: zlib.brotliCompressSync(text, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9 } }) };
    let first = true; html = html.replace(TAG[kind], () => { if (!first) return ''; first = false; return kind === 'css' ? '<link rel="stylesheet" href="/' + name + '">\n' : '<script src="/' + name + '"></script>\n'; });
  }
  built = { html, out, files, stamp: stamp(files) }; checked = Date.now(); return built;
}

const r = express.Router(), missing = res => { res.writeHead(404, SEC); res.end('Not found'); };
r.get(['/', '/index.html'], (req, res) => { const { html } = build(); res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Content-Security-Policy': CSP, ...SEC }); res.end(html); });
r.get('/:name', (req, res, next) => { const f = Object.hasOwn(build().out, req.params.name) && built.out[req.params.name]; if (!f) return next();
  const br = /\bbr\b/.test(req.headers['accept-encoding'] || ''); res.writeHead(200, { 'Content-Type': f.type, 'Cache-Control': FOREVER, Vary: 'Accept-Encoding', ...(br ? { 'Content-Encoding': 'br' } : {}), ...SEC }); res.end(br ? f.br : f.text); });
r.get('/favicon.ico', (req, res) => { res.writeHead(204); res.end(); });
r.use('/images', express.static(path.join(FRONTEND, 'images'), { index: false, redirect: false, setHeaders: res => { res.setHeader('Cache-Control', 'public, max-age=86400'); for (const k in SEC) res.setHeader(k, SEC[k]); } }));
r.get('/sounds/:file', (req, res) => { const m = /^(notification|meeting|call|ringback)\.(mp3|ogg|wav|m4a)$/.exec(req.params.file); if (!m) return missing(res);
  fs.readFile(path.join(SOUNDS, m[0]), (e, b) => { if (e) return missing(res); res.writeHead(200, { 'Content-Type': SOUND_TYPES[m[2]], 'Cache-Control': 'no-cache', ...SEC }); res.end(b); }); });

module.exports = r;
