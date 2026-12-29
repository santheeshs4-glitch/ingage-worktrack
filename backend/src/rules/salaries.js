'use strict';
/* Salaries: only Admin and HR change them. */
const { emp } = require('../data/state');
const { eq } = require('../lib/util');

module.exports = function salaries(ctx) {
  const { list, s, isAdmin, hr, deny, u, put, drop } = ctx;
  const { up, del } = list('SAL', 'id'), L = s.SAL = s.SAL || [], may = isAdmin || hr, num = v => Math.max(0, Math.min(1e9, Math.round(+v || 0)));
  up.forEach(raw => {
    if (!may) return deny('Only Admin or HR can change salaries.'); const e = emp(raw.id); if (!e) return deny('Person not found.');
    const ex = L.find(x => +x.id === e.id), x = { id: e.id, gross: num(raw.gross), basic: num(raw.basic), hra: num(raw.hra), oth: num(raw.oth), pf: num(raw.pf), tax: num(raw.tax), oded: num(raw.oded) };
    x.upd = ex && eq(Object.assign({}, ex, { upd: 0, by: 0 }), Object.assign({}, x, { upd: 0, by: 0 })) ? ex.upd : Date.now(); x.by = ex && x.upd === ex.upd ? ex.by : u.id;
    put(L, 'id', x);
  });
  del.forEach(k => { if (!may) return deny('Only Admin or HR can change salaries.'); drop(L, 'id', k); });
};
