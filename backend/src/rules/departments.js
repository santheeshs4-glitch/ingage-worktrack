'use strict';
/* Departments. */
const { shortText } = require('../lib/util');

module.exports = function departments(ctx) {
  const { list, s, isAdmin, hr, deny, put, drop } = ctx;
  const { up, del } = list('DPT', 'id'), L = s.DPT = s.DPT || [], may = isAdmin || hr;
  up.forEach(raw => {
    if (!may) return deny('Only Admin or HR can change departments.');
    const n = String(raw.n || '').trim().slice(0, 60); if (!n) return deny('Enter a department name.');
    if (L.some(d => String(d.id) !== String(raw.id) && d.n.toLowerCase() === n.toLowerCase())) return deny('That department already exists.');
    const ex = L.find(d => String(d.id) === String(raw.id));
    if (ex && ex.n !== n) { s.E.forEach(e => { if (e.dept === ex.n) { e.dept = n; ctx.changed = true; } }); s.PJ.forEach(p => { if (p.dept === ex.n) { p.dept = n; ctx.changed = true; } }); }
    put(L, 'id', { id: String(raw.id).slice(0, 40), n, head: s.E.some(e => e.id === +raw.head) ? +raw.head : 0, d: shortText(raw.d).slice(0, 300) });
  });
  del.forEach(k => { if (!may) return deny('Only Admin or HR can change departments.'); const d = L.find(x => String(x.id) === String(k)); if (!d) return;
    if (s.E.some(e => e.dept === d.n && e.status === 'Active')) return deny('Move the people out of “' + d.n + '” before removing it.'); drop(L, 'id', k); });
};
