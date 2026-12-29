'use strict';
/* What a person may see. */
const { S, subs } = require('../data/state');
const { strip } = require('../lib/util');

function view(u) {
  const s = S(), all = u.role !== 'Employee', A = {};
  if (all) Object.assign(A, s.A); else Object.keys(s.A).forEach(d => { if (s.A[d][u.id]) A[d] = { [u.id]: s.A[d][u.id] }; });
  return { E: s.E.map(strip), T: s.T, A, PJ: s.PJ, H: s.H || [], CO: (s.CO || []).filter(c => all || c.emp === u.id), pol: s.pol,
    L: s.L.filter(l => all || l.emp === u.id || l.alt === u.id || (Array.isArray(l.cc) && l.cc.includes(u.id))), M: (s.M || []).filter(m => m.by === u.id || (m.inv || []).includes(u.id)), K: (s.K || []).filter(k => k.by === u.id || (k.to || []).includes(u.id)), P: s.P.filter(p => all || p.emp === u.id),
    N: s.N.filter(n => n.to === u.id), C: s.C.filter(c => (c.m || []).includes(u.id)),
    DPT: s.DPT || [],
    AC: (() => { const mine = subs(u.id); return (s.AC || []).filter(c => c.emp === u.id || ['Admin', 'HR'].includes(u.role) || mine.includes(c.emp)); })(),
    /* appraisals: HR, Admin and CEO see all; managers see their team's; people see their own once shared */
    APR: ['Admin', 'HR', 'CEO'].includes(u.role) ? (s.APR || []) : [], /* appraisals: only Admin, HR and the CEO */
    /* salaries: Admin, HR and CEO see all; everyone else only their own */
    SAL: (s.SAL || []).filter(x => ['Admin', 'HR', 'CEO'].includes(u.role) || +x.id === u.id) };
}

module.exports = { view };
