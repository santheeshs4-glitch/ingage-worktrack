'use strict';
/* Chats: members only; messages of different people are merged, never lost. */
const { okId, ids } = require('../lib/util');

module.exports = function chats(ctx) {
  const { list, u, s, deny, put, isAdmin, drop } = ctx;
  const { up, del } = list('C', 'id');
  const flag = (o, i) => !!(o && typeof o === 'object' && o[i]), own = (o, inc) => { const r = Object.assign({}, o); if (flag(inc, u.id)) r[u.id] = 1; else delete r[u.id]; return r; };
  /* a message as its writer sent it: always signed with the person who is signed in */
  const mine1 = m => { const n = Object.assign({}, m, { by: u.id, at: Math.min(+m.at || Date.now(), Date.now() + 3e5) }); delete n.rx; delete n.sv; return n; };
  const good = m => m && typeof m === 'object' && okId(m.id) && (m.by == null || +m.by === u.id);
  /* others may only react to or save a message; only its writer can delete it */
  const touch = (o, m) => { const n = Object.assign({}, o);
    if (m.del && !o.del && o.by === u.id && !o.sys) return Object.assign(n, { del: 1, tx: '', fo: 0, fl: [], rx: {} });
    if (o.del) return n;
    const rx = {}; Object.keys(o.rx || {}).forEach(k => { const l = o.rx[k].filter(i => i !== u.id); if (l.length) rx[k] = l; });
    if (m.rx && typeof m.rx === 'object') Object.keys(m.rx).forEach(k => { if (k.length <= 16 && !/[\w<>"'&\\]/.test(k) && Array.isArray(m.rx[k]) && m.rx[k].includes(u.id)) rx[k] = (rx[k] || []).concat(u.id); });
    if (o.rx || Object.keys(rx).length) n.rx = rx;
    if (o.sv || flag(m.sv, u.id)) n.sv = own(o.sv, m.sv); return n; };
  up.forEach(inc => {
    const ex = s.C.find(c => c.id === inc.id), mem = ids(inc.m).filter(i => s.E.some(e => e.id === i)), msgs = (Array.isArray(inc.msgs) ? inc.msgs : []).filter(m => m && typeof m === 'object');
    if (!ex) { if (!mem.includes(u.id)) return deny('You are not in that chat.');
      const dm = /^dm(\d+)_(\d+)$/.exec(inc.id); if (dm && !(mem.length === 2 && mem.includes(+dm[1]) && mem.includes(+dm[2]))) return deny('You are not in that chat.');
      inc.m = mem; inc.by = u.id; inc.msgs = msgs.filter(good).slice(-500).map(mine1); return put(s.C, 'id', inc); }
    if (!(ex.m || []).includes(u.id)) return deny('You are not in that chat.');
    const sent = new Map(msgs.map(m => [m.id, m])), have = new Set((ex.msgs || []).map(m => m.id));
    const merged = (ex.msgs || []).map(o => sent.has(o.id) ? touch(o, sent.get(o.id)) : o).concat([...sent.values()].filter(m => !have.has(m.id) && good(m)).map(mine1)).sort((a, b) => a.at - b.at).slice(-500);
    const n = Object.assign({}, ex, { msgs: merged, lat: Math.max(ex.lat || 0, Math.min(+inc.lat || 0, Date.now() + 3e5)) }), boss2 = isAdmin || ex.by === u.id;
    n.rd = Object.assign({}, ex.rd); if (inc.rd && +inc.rd[u.id] > (n.rd[u.id] || 0)) n.rd[u.id] = +inc.rd[u.id];
    ['fv', 'mu'].forEach(k => { if (ex[k] || flag(inc[k], u.id)) n[k] = own(ex[k], inc[k]); });
    if (Array.isArray(inc.pins)) n.pins = inc.pins.filter(p => merged.some(m => m.id === p && !m.del)).slice(-50);
    if (boss2 && mem.length && ex.t !== 'dm') { n.m = mem; if (inc.n) n.n = String(inc.n).slice(0, 40); if (isAdmin && mem.includes(+inc.by)) n.by = +inc.by; }
    else if (mem.length && !mem.includes(u.id) && ex.t !== 'dm' && !ex.locked) n.m = ex.m.filter(i => i !== u.id); /* leaving a group */
    put(s.C, 'id', n);
  });
  del.forEach(k => { const ex = s.C.find(c => c.id === k); if (!ex || !(ex.m || []).includes(u.id)) return;
    if (isAdmin || (ex.t === 'group' && ex.by === u.id)) drop(s.C, 'id', k); else deny('Only the person who created the group or an Admin can delete it.'); });
};
