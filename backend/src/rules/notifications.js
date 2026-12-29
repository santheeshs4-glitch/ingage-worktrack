'use strict';
/* Notifications: only your own; the sender is stamped here. */
const { okId } = require('../lib/util');

module.exports = function notifications(ctx) {
  const { list, s, u, drop } = ctx;
  const { up, del } = list('N', 'id');
  up.forEach(inc => { const ex = s.N.find(n => n.id === inc.id), to = +inc.to; if (!s.E.some(e => e.id === to)) return;
    if (ex) { if (ex.to === u.id && !!ex.rd !== !!inc.rd) { ex.rd = inc.rd ? 1 : 0; ctx.changed = true; } return; }
    const n = { id: String(inc.id), to, tx: String(inc.tx || '').slice(0, 600), at: Date.now(), rd: 0, p: okId(inc.p) ? String(inc.p) : '', s: okId(inc.s) ? String(inc.s) : '', ty: okId(inc.ty) ? String(inc.ty) : 'info', k: String(inc.k || '').slice(0, 80) };
    if (to !== u.id) n.by = u.id; s.N.unshift(n); ctx.changed = true; });
  del.forEach(k => { const ex = s.N.find(n => n.id === k); if (ex && ex.to === u.id) drop(s.N, 'id', k); });
  if (s.N.length > 4000) s.N.length = 4000;
};
