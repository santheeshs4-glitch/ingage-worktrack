'use strict';
/* Holds back an answer until the change behind it is safely stored. */
function capture() {
  let code = 200, fin; const hdr = {}, chunks = [], done = new Promise(r => { fin = r; });
  const res = { headersSent: false, writeHead(c, h) { code = c; Object.assign(hdr, h || {}); return res; }, setHeader(k, v) { hdr[k] = v; }, write(b) { chunks.push(Buffer.from(b)); return true; }, end(b) { if (b) chunks.push(Buffer.from(b)); fin(); }, on() {} };
  return { res, done, code: () => code, flush(real) { real.writeHead(code, hdr); real.end(Buffer.concat(chunks)); } };
}
function fail(res, code, obj) { if (res.headersSent) return; res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
module.exports = { capture, fail };
