'use strict';
/* Small helpers without any state: dates in office time, checks of what the browser sends, passwords. */
const crypto = require('crypto');

const officeNow = (at = Date.now()) => new Date(at + 330 * 60000).toISOString();
const today = () => officeNow().slice(0, 10);
const hasCheckout = r => r && r.s === 'P' && r.in && r.out;
const weeklyOff = (d, off = [0, 6]) => off.includes(d.getDay()) &&
  (d.getDay() !== 6 || Math.floor((d.getDate() - 1) / 7) % 2 === 1);
const clone = o => JSON.parse(JSON.stringify(o));
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const mkHash = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString('hex');
const same = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y) };
const dataUrl = d => /^data:([^;,]+)(?:;[^,]*)?;base64,([\s\S]*)$/.exec(d || '');
const strip = e => { const c = Object.assign({}, e); delete c._pw; delete c._cur; return c; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const okYmd = x => /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')), okHm = x => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(x || ''));
const okId = x => /^[\w.:-]{1,60}$/.test(String(x)), plain = x => String(x == null ? '' : x).replace(/[<>"'&]/g, '');
const toMin = t => +t.slice(0, 2) * 60 + +t.slice(3, 5);
const shortText = v => String(v == null ? '' : v).slice(0, 2000);
const httpLink = x => { x = String(x || '').trim().slice(0, 400); return /^https?:\/\/[^\s<>"']+$/i.test(x) ? x : ''; };
const nowText = () => today() + ' ' + officeNow().slice(11, 16); /* 2026-12-31 18:45, office time */
const ids = v => [...new Set((Array.isArray(v) ? v : []).map(Number))]; /* a list of ids, each once */

module.exports = { officeNow, today, hasCheckout, weeklyOff, clone, sha, mkHash, same, eq, okYmd, okHm, okId, plain, toMin, dataUrl, strip, shortText, httpLink, nowText, ids };
