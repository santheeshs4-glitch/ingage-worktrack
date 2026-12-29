'use strict';
/* Answers, and reading what the browser sends. */
const { MAX_BODY, SECURE, EXTERNAL } = require('../config'), { clone } = require('../lib/util');

const SEC = { 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' };
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com data:; img-src 'self' data: blob:; media-src 'self' blob: data:; frame-src 'self' blob:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
function send(res, code, obj, extra) { const b = JSON.stringify(obj); res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SEC, extra)); res.end(b); }
/* the JSON sent by the browser; kept as sent, because a request can be done again when two people save at the same moment */
function readBody(req) {
  if (process.env.VERCEL) { let b; try { b = req.body; } catch (e) { return Promise.reject({ code: 400, msg: 'Bad request.' }); }
    if (b !== undefined) { try { return Promise.resolve(Buffer.isBuffer(b) ? JSON.parse(b.toString() || '{}') : typeof b === 'string' ? JSON.parse(b || '{}') : (b || {})); } catch (e) { return Promise.reject({ code: 400, msg: 'Bad request.' }); } } }
  return new Promise((ok, no) => { let n = 0; const c = []; req.on('data', d => { n += d.length; if (n > MAX_BODY) { no({ code: 413, msg: 'That is too large to save. Try smaller files.' }); req.destroy(); } else c.push(d); });
  req.on('end', () => { try { ok(JSON.parse(Buffer.concat(c).toString() || '{}')); } catch (e) { no({ code: 400, msg: 'Bad request.' }); } }); req.on('error', () => no({ code: 400, msg: 'Bad request.' })); }); }
const body = async req => { const b = await (req.wtBody = req.wtBody || readBody(req)); return EXTERNAL ? clone(b) : b; };
const cookie = (v, remember) => 'sid=' + v + '; HttpOnly; SameSite=Lax; Path=/' + (SECURE ? '; Secure' : '') + (v ? '; Max-Age=' + (remember ? 30 : 1) * 86400 : '; Max-Age=0');

module.exports = { SEC, CSP, send, body, cookie };
