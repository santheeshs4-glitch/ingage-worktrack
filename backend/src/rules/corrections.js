'use strict';
/* Attendance corrections: the person asks, a manager, Admin or HR decides, never their own. */
const { emp } = require('../data/state');
const { BOSS } = require('../lib/constants');
const { today, officeNow, okYmd, okHm } = require('../lib/util');

module.exports = function corrections(ctx) {
  const { list, s, u, isAdmin, hr, mine, deny, pol, drop } = ctx;
  const { up, del } = list('AC', 'id'), AC = s.AC = s.AC || [], priv = e => e !== u.id && (isAdmin || hr || mine.includes(e)), td = today(), now = officeNow().slice(11, 16);
  const tell = (to, tx, ty, tab) => ctx.tell(to, tx, { p: 'att', s: tab, ty });
  const span = c => c.d + ' (' + c.in + (c.out ? '–' + c.out : '') + ')';
  up.forEach(raw => {
    const ex = AC.find(c => c.id == raw.id);
    if (!ex) {
      if (+raw.emp !== u.id) return deny('You can only ask to correct your own attendance.');
      const d = String(raw.d), tin = String(raw.in || ''), out = String(raw.out || ''), why = String(raw.why || '').trim().slice(0, 300), old = new Date(td + 'T00:00:00Z'); old.setUTCDate(old.getUTCDate() - 60);
      if (!okYmd(d) || d > td || d < old.toISOString().slice(0, 10)) return deny('Choose a date in the last 60 days.');
      if (!okHm(tin) || (out && !okHm(out)) || (!out && d !== td)) return deny('Enter the check-in and check-out times.');
      if (out && out <= tin) return deny('The check-out time must be after the check-in time.');
      if (d === td && (tin > now || out > now)) return deny('The time cannot be in the future.');
      if (!why) return deny('Enter a reason for the correction.');
      const cur = (s.A[d] || {})[u.id]; if (cur && cur.s === 'L') return deny('You are on approved leave on ' + d + '.');
      if (AC.some(c => c.emp === u.id && c.d === d && c.st === 'Pending')) return deny('You already have a request waiting for ' + d + '.');
      const c = { id: raw.id, emp: u.id, d, in: tin, out, why, st: 'Pending', at: Date.now(), by: 0, dat: '', note: '', was: cur ? { s: cur.s, in: cur.in || '', out: cur.out || '' } : null };
      if (raw.od) Object.assign(c, { od: 1, pl: String(raw.pl || '').slice(0, 120), crs: String(raw.crs || '').slice(0, 120), dn: Math.min(12, Math.max(1, Math.round(+raw.dn || 1))) });
      AC.unshift(c); ctx.changed = true;
      const m = emp(u.mgr), to = m && m.status === 'Active' && BOSS(m.role) ? [m.id] : s.E.filter(e => e.status === 'Active' && ['Admin', 'HR'].includes(e.role)).map(e => e.id);
      to.forEach(i => tell(i, u.name + ' asked to correct attendance for ' + span(c) + ': ' + why, 'warn', 'team'));
      return;
    }
    if (raw.st === ex.st) return;
    if (!priv(ex.emp)) return deny("You can't decide this correction.");
    if (ex.st !== 'Pending' || !['Approved', 'Rejected'].includes(raw.st)) return deny('This request has already been answered.');
    if (raw.st === 'Approved') {
      const day = s.A[ex.d] = s.A[ex.d] || {}, cur = day[ex.emp] || {}, out = ex.out || cur.out || '';
      if (cur.s === 'L') return deny('This person is on approved leave that day.');
      const rec = { s: 'P', in: ex.in, late: !ex.od && ex.in > (pol.start || '10:00'), cor: 1 };
      if (out) { rec.out = out; rec.early = !ex.od && out < (pol.end || '19:00'); }
      if (ex.od) Object.assign(rec, { od: 1, pl: ex.pl, crs: ex.crs, dn: ex.dn, man: 1 });
      for (const k of ['act', 'idl', 'idw', 'checkoutReminder']) if (k in cur) rec[k] = cur[k];
      day[ex.emp] = rec;
    }
    Object.assign(ex, { st: raw.st, by: u.id, dat: td, note: String(raw.note || '').slice(0, 300) }); ctx.changed = true;
    tell(ex.emp, u.name + (ex.st === 'Approved' ? ' approved' : ' rejected') + ' your attendance correction for ' + span(ex) + (ex.note ? ': ' + ex.note : ''), ex.st === 'Approved' ? 'ok' : 'warn', 'me');
  });
  del.forEach(k => { const ex = AC.find(c => String(c.id) === String(k)); if (!ex) return;
    if (ex.emp === u.id && ex.st === 'Pending') drop(AC, 'id', k); else deny('Only your own waiting request can be cancelled.'); });
  if (AC.length > 5000) { AC.length = 5000; ctx.changed = true; }
};
