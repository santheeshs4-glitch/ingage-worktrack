'use strict';
/* Holidays: everyone reads, only HR changes. */
const { okYmd } = require('../lib/util');

module.exports = function holidays(ctx) {
  const { list, u, s, deny, put, drop } = ctx;
  const { up, del } = list('H', 'id'), may = u.role === 'HR', H = s.H = s.H || [];
  up.forEach(raw => { if (!may) return deny('Only HR can add or update holidays.');
    const inc = { id: +raw.id, d: String(raw.d || ''), n: String(raw.n || '').trim().slice(0, 80), t: String(raw.t || 'Festival').slice(0, 20), r: raw.r ? 1 : 0 };
    if (!inc.id || !okYmd(inc.d) || !inc.n) return deny('A holiday needs a valid date and a name.');
    put(H, 'id', inc); });
  del.forEach(k => { if (!may) return deny('Only HR can add or update holidays.'); drop(H, 'id', k); });
};
