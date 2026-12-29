'use strict';
/* Compensatory-off credits. */
const { today, okYmd } = require('../lib/util');

module.exports = function compoffs(ctx) {
  const { list, s, u, isAdmin, mine, deny, put, drop } = ctx;
  const { up, del } = list('CO', 'id'), CO = s.CO = s.CO || [], priv = e => e !== u.id && (isAdmin || u.role === 'HR' || mine.includes(e));
  up.forEach(raw => {
    const ex = CO.find(c => c.id == raw.id), eid = ex ? ex.emp : +raw.emp;
    if (!s.E.some(e => e.id === eid)) return;
    if (!ex) {
      if (!okYmd(raw.d)) return deny('Choose the date you worked.');
      if (eid !== u.id && !priv(eid)) return deny("You can't add comp-off for that person.");
      const own = eid === u.id;
      return put(CO, 'id', { id: raw.id, emp: eid, d: String(raw.d), days: Math.min(3, Math.max(1, Math.round(+raw.days || 1))), why: String(raw.why || '').slice(0, 200), st: own ? 'Pending' : 'Approved', by: own ? 0 : u.id, at: today(), note: '' });
    }
    if (!priv(eid)) return deny("You can't approve this comp-off.");
    if (!['Approved', 'Rejected'].includes(raw.st)) return;
    put(CO, 'id', Object.assign({}, ex, { st: raw.st, by: u.id, at: today(), note: String(raw.note || '').slice(0, 200) }));
  });
  del.forEach(k => { const ex = CO.find(c => String(c.id) === String(k)); if (!ex) return;
    if ((ex.emp === u.id && ex.st === 'Pending') || priv(ex.emp)) drop(CO, 'id', k); else deny("You can't remove that comp-off."); });
};
