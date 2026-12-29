'use strict';
/* Appraisals: only Admin, HR and the CEO; nobody writes their own. */
const { emp } = require('../data/state');
const { eq, shortText } = require('../lib/util');

module.exports = function appraisals(ctx) {
  const { list, s, isAdmin, hr, u, deny, put, drop } = ctx;
  const { up, del } = list('APR', 'id'), L = s.APR = s.APR || [], may = isAdmin || hr || u.role === 'CEO', ST = ['Draft', 'Final'];
  up.forEach(raw => {
    if (!may) return deny('Only Admin, HR or the CEO can manage appraisals.');
    const ex = L.find(a => String(a.id) === String(raw.id)), e = emp(ex ? ex.emp : raw.emp); if (!e) return deny('Person not found.');
    if (e.id === u.id) return deny("You can't write your own appraisal."); if (e.role === 'Admin') return deny('The Admin account is not appraised.');
    const a = { id: String(raw.id).slice(0, 40), emp: e.id, by: ex ? ex.by : u.id, per: String(raw.per || '').slice(0, 20), r: Math.max(1, Math.min(5, Math.round(+raw.r || 1))),
      g: shortText(raw.g), s: shortText(raw.s), i: shortText(raw.i), c: shortText(raw.c), st: ST.includes(raw.st) ? raw.st : 'Draft', at: ex ? ex.at : Date.now() };
    a.upd = ex && eq(Object.assign({}, ex, { upd: 0 }), Object.assign({}, a, { upd: 0 })) ? ex.upd : Date.now();
    put(L, 'id', a);
  });
  del.forEach(k => { if (!may) return deny('Only Admin, HR or the CEO can manage appraisals.'); drop(L, 'id', k); });
};
