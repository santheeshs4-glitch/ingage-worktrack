'use strict';
/* Projects. Renaming one carries its tasks along. */
const { okYmd } = require('../lib/util');

module.exports = function projects(ctx) {
  const { list, s, boss, deny, u, drop, put } = ctx;
  const { up, del } = list('PJ', 'n'), PJ = s.PJ, lc = x => String(x).toLowerCase();
  up.forEach(raw => {
    if (!boss) return deny('Only managers can edit projects.');
    const n = String(raw.n || '').trim().slice(0, 80); if (!n) return deny('Enter a project name.');
    const ro = raw.ro ? String(raw.ro) : '', old = ro && ro !== n ? PJ.find(p => p.n === ro) : null;
    const exact = PJ.find(p => p.n === n);
    if (PJ.some(p => lc(p.n) === lc(n) && p !== exact && p !== old) || (old && exact)) return deny('That project already exists.');
    const prev = PJ.find(p => p.n === n) || old || {};
    const inc = Object.assign({}, raw, { n, dept: String(raw.dept || '').slice(0, 60), d: String(raw.d == null ? '—' : raw.d).slice(0, 300) || '—', due: okYmd(raw.due) ? raw.due : '',
      by: prev.by || +raw.by || u.id, mem: (Array.isArray(raw.mem) ? raw.mem : []).map(Number).filter((i, x, a) => s.E.some(e => e.id === i) && a.indexOf(i) === x) });
    delete inc.ro;
    if (old) { s.T.forEach(t => { if (t.project === old.n) t.project = n; }); drop(PJ, 'n', old.n); ctx.changed = true; }
    put(PJ, 'n', inc);
  });
  del.forEach(k => { if (!boss) return deny('Only managers can edit projects.');
    if (s.T.some(t => t.project === k)) return deny('This project still has tasks. Delete or move them first.');
    drop(PJ, 'n', k); });
};
