'use strict';
/* Reading records: as the API shows them, with filters, search, sorting and pages. */
const { FIELDS } = require('../data/fields'), { bad, CHECK, HINT } = require('./input');

const PUBLIC = c => FIELDS[c].c === 'A' ? ['id', ...FIELDS.A.row.names] : FIELDS[c].full.names;
const attId = (d, e) => d + '_' + e;
function rows(c, V) {
  if (c === 'A') return Object.keys(V.A).sort().flatMap(d => Object.keys(V.A[d]).map(e => ({ id: attId(d, e), ...FIELDS.A.row.enc({ d, e: +e, ...V.A[d][e] }) })));
  return (V[c] || []).map(x => show(c, x));
}
function show(c, x) { /* chats are listed without their messages: those have an address of their own */
  if (c === 'C') { const { msgs, ...r } = x; return { ...FIELDS.C.full.enc(r), messageCount: (msgs || []).length }; }
  if (c === 'pol') { const { v2, ...r } = x; return FIELDS.pol.full.enc(r); }
  return FIELDS[c].full.enc(x);
}
/* ?status=Pending&assignedTo=7   ?from=2026-12-01&to=2026-12-31   ?q=robot   ?sort=-dueDate   ?limit=50&skip=100 */
function pick(list, q, names, date) {
  const { from, to, q: find, sort, limit, skip, ...eq } = q;
  for (const k of Object.keys(q)) if (typeof q[k] !== 'string') bad('"' + k + '" can be given only once');
  for (const k of Object.keys(eq)) { if (!names.includes(k)) bad('Unknown filter "' + k + '". Fields: ' + names.join(', ')); const v = eq[k]; list = list.filter(x => Array.isArray(x[k]) ? x[k].some(y => String(y) === v) : v === 'true' || v === 'false' ? !!x[k] === (v === 'true') : String(x[k] == null ? '' : x[k]) === v); }
  if (from != null || to != null) { if (!date) bad('from / to cannot be used here'); if ([from, to].some(d => d != null && !CHECK.d(d))) bad('from / to ' + HINT.d); list = list.filter(x => (from == null || x[date] >= from) && (to == null || x[date] <= to)); }
  if (find) { const f = find.toLowerCase(); list = list.filter(x => Object.values(x).some(v => typeof v === 'string' && v.toLowerCase().includes(f))); }
  if (sort) { const k = sort.replace(/^-/, ''), s = sort[0] === '-' ? -1 : 1; if (!names.includes(k)) bad('Unknown sort field "' + k + '"'); list = list.slice().sort((a, b) => s * (typeof a[k] === 'number' && typeof b[k] === 'number' ? a[k] - b[k] : String(a[k] == null ? '' : a[k]).localeCompare(String(b[k] == null ? '' : b[k])))); }
  const int = (v, d, max) => { if (v == null) return d; if (!/^\d+$/.test(v)) bad('limit and skip must be numbers'); return Math.min(+v, max); }, n = int(skip, 0, 1e9), l = int(limit, 200, 2000);
  return { total: list.length, skip: n, limit: l, items: list.slice(n, n + l) };
}

module.exports = { PUBLIC, attId, rows, show, pick };
