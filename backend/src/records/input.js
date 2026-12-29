'use strict';
/* Checks what is sent to the /api addresses of the records: only known fields, each of the right kind. */
const { FIELDS } = require('../data/fields'), { txtId } = require('./ids');

class Bad extends Error { constructor(msg, code = 400) { super(msg); this.msg = msg; this.code = code; } }
const bad = (m, c) => { throw new Bad(m, c); };

/* what may be sent: name:type, ! = needed for a new record.  s text · n number · b yes/no · d date · t time · a list of ids · l list of texts · f files · y leave types */
const FILES_MAX = 3, FILE_BYTES = 2 * 1024 * 1024;
const CHECK = {
  s: v => typeof v === 'string' || typeof v === 'number' ? String(v).trim().slice(0, 4000) : undefined,
  n: v => v !== '' && v !== null && typeof v !== 'boolean' && Number.isFinite(+v) && !Array.isArray(v) ? +v : undefined,
  b: v => v === true || v === 1 || v === 'true' ? 1 : v === false || v === 0 || v === 'false' ? 0 : undefined,
  d: v => { if (v === '') return ''; const m = /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z'); return m && !isNaN(m) && m.toISOString().slice(0, 10) === v ? v : undefined; },
  t: v => v === '' || /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : undefined,
  a: v => Array.isArray(v) && v.length <= 500 && v.every(x => Number.isInteger(+x)) ? v.map(Number) : undefined,
  l: v => Array.isArray(v) && v.length <= 500 && v.every(x => typeof x === 'string') ? v : undefined,
  f: v => Array.isArray(v) && v.length <= FILES_MAX && v.every(x => x && typeof x === 'object') ? v : undefined,
  y: v => Array.isArray(v) && v.length <= 50 && v.every(x => x && typeof x.name === 'string' && Number.isFinite(+x.daysPerYear) && +x.daysPerYear >= 0) ? v : undefined
};
const HINT = { s: 'must be text', n: 'must be a number', b: 'must be true or false', d: 'must be a date like 2026-12-31', t: 'must be a time like 09:30', a: 'must be a list of ids', l: 'must be a list of texts', f: 'must be a list of at most ' + FILES_MAX + ' files', y: 'must be a list like [{"name":"Casual Leave","daysPerYear":12}]' };

/* files are sent as {name, type, data: "data:…;base64,…"}; a file that is already there is kept by sending its id */
function files(list, old, u) {
  return list.map(f => { const ex = f.id && (old || []).find(o => String(o.id) === String(f.id)); if (ex) return ex;
    const m = /^data:([\w.+-]+\/[\w.+-]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(f.data || '')); if (!m || !f.name) bad('A new file needs a name and data ("data:<type>;base64,…").');
    const sz = Buffer.from(m[2], 'base64').length; if (sz > FILE_BYTES) bad('"' + String(f.name).slice(0, 80) + '" is larger than 2 MB.');
    return { id: txtId(), n: String(f.name).slice(0, 200), ty: m[1], sz, d: f.data, by: u.id, at: Date.now() }; });
}

const parse = spec => Object.fromEntries((spec || '').split(' ').filter(Boolean).map(x => { const m = /^(\w+):(\w)(!?)$/.exec(x); return [m[1], { t: m[2], need: !!m[3] }]; }));
const SPECIAL = { password: '_pw', currentPassword: '_cur' };
function input(c, b, spec, isNew) {
  if (!b || typeof b !== 'object' || Array.isArray(b)) bad('Send the record as JSON, for example {"' + Object.keys(spec)[0] + '": …}'); const v = {};
  for (const k of Object.keys(b)) { if (!Object.hasOwn(spec, k)) bad('"' + k + '" can\'t be set here. Fields: ' + Object.keys(spec).join(', ')); const x = CHECK[spec[k].t](b[k]); if (x === undefined) bad('"' + k + '" ' + HINT[spec[k].t]); v[SPECIAL[k] || FIELDS[c].full.short(k) || k] = x; }
  if (isNew) { const miss = Object.keys(spec).filter(k => spec[k].need && (!(k in b) || b[k] === '' || (Array.isArray(b[k]) && !b[k].length))); if (miss.length) bad('Needed: ' + miss.join(', ')); }
  else if (!Object.keys(v).length) bad('Nothing to change. Fields: ' + Object.keys(spec).join(', '));
  else { const e = Object.keys(b).filter(k => spec[k].need && (b[k] === '' || (typeof b[k] === 'string' && !b[k].trim()) || (Array.isArray(b[k]) && !b[k].length))); if (e.length) bad('This can\'t be empty: ' + e.join(', ')); }
  return v;
}

module.exports = { Bad, bad, CHECK, HINT, FILES_MAX, files, parse, SPECIAL, input };
