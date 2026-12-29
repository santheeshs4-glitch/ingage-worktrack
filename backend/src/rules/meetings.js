'use strict';
/* Meetings: the organiser changes them, guests only join. */
const { eq, httpLink, okYmd, okHm, ids } = require('../lib/util');

module.exports = function meetings(ctx) {
  const { list, s, u, deny, put, isAdmin, drop } = ctx;
  const { up, del } = list('M', 'id'), M = s.M = s.M || [];
  const dur = x => Math.min(480, Math.max(5, Math.round(+x || 30)));
  const invs = (a, org) => ids(a).filter(i => i !== org && s.E.some(e => e.id === i && e.status === 'Active'));
  const pushM = (to, tx) => ctx.tell(to, tx, { p: 'meet', ty: 'meet' });
  const when = m => m.d + ' ' + m.tm;
  up.forEach(raw => {
    const ex = M.find(m => String(m.id) === String(raw.id));
    if (!ex) {
      const t = String(raw.t || '').trim().slice(0, 120);
      if (!t) return deny('Enter a meeting title.');
      if (!okYmd(raw.d) || !okHm(raw.tm)) return deny('Choose a valid date and start time for the meeting.');
      const inv = invs(raw.inv, u.id); if (!inv.length) return deny('Invite at least one person.');
      const m = { id: String(raw.id).slice(0, 40), t, d: String(raw.d), tm: String(raw.tm), dur: dur(raw.dur), by: u.id, inv, link: httpLink(raw.link), note: String(raw.note || '').slice(0, 500), st: 'Scheduled', j: {}, at: Date.now() };
      put(M, 'id', m); inv.forEach(i => pushM(i, u.name + ' invited you to “' + t + '” on ' + when(m))); return;
    }
    const organiser = ex.by === u.id || isAdmin, guest = (ex.inv || []).includes(u.id);
    if (!organiser && !guest) return deny("You can't change that meeting.");
    const nx = Object.assign({}, ex, { j: Object.assign({}, ex.j) });
    /* joining: allowed for the organiser and every invitee, for themselves only */
    if ((ex.by === u.id || guest) && raw.j && typeof raw.j === 'object' && raw.j[u.id] && !nx.j[u.id]) nx.j[u.id] = Date.now();
    if (organiser) {
      const t = String(raw.t == null ? ex.t : raw.t).trim().slice(0, 120); if (!t) return deny('Enter a meeting title.');
      const d = raw.d == null ? ex.d : raw.d, tm = raw.tm == null ? ex.tm : raw.tm; if (!okYmd(d) || !okHm(tm)) return deny('Choose a valid date and start time for the meeting.');
      const inv = raw.inv == null ? ex.inv : invs(raw.inv, ex.by); if (!inv.length) return deny('Invite at least one person.');
      const st = raw.st === 'Cancelled' ? 'Cancelled' : 'Scheduled';
      Object.assign(nx, { t, d: String(d), tm: String(tm), dur: raw.dur == null ? ex.dur : dur(raw.dur), inv, link: raw.link == null ? ex.link : httpLink(raw.link), note: raw.note == null ? ex.note : String(raw.note).slice(0, 500), st });
      const moved = nx.d !== ex.d || nx.tm !== ex.tm; if (moved) nx.j = {};
      if (!eq(ex, nx)) {
        const people = [...new Set(ex.inv.concat(inv))].filter(i => i !== ex.by);
        if (st === 'Cancelled' && ex.st !== 'Cancelled') people.forEach(i => pushM(i, u.name + ' cancelled the meeting “' + ex.t + '” (' + when(ex) + ')'));
        else if (st !== 'Cancelled' && (moved || t !== ex.t)) inv.forEach(i => pushM(i, u.name + ' updated the meeting “' + t + '”: now ' + when(nx)));
        inv.filter(i => !ex.inv.includes(i)).forEach(i => st !== 'Cancelled' && !moved && t === ex.t && pushM(i, u.name + ' invited you to “' + t + '” on ' + when(nx)));
      }
    }
    put(M, 'id', nx);
  });
  del.forEach(k => { const ex = M.find(m => String(m.id) === String(k)); if (!ex) return;
    if (ex.by === u.id || isAdmin) drop(M, 'id', k); else deny("You can't delete that meeting."); });
  if (M.length > 3000) { M.sort((a, b) => (b.d + b.tm).localeCompare(a.d + a.tm)); M.length = 3000; }
};
