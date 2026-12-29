'use strict';
/* Attendance. Your own is recorded at the real time; past days need a correction request. */
const { eq, okHm, today, officeNow, toMin, hasCheckout, okYmd } = require('../lib/util');

module.exports = function attendance(ctx) {
  const { P, s, u, approver, mine, deny, isAdmin, hr } = ctx;
  (P.A && Array.isArray(P.A.up) ? P.A.up : []).forEach(x => {
    const d = String(x && x.d), e = +(x && x.e);
    if (!okYmd(d) || !s.E.some(q => q.id === e) || !x.r || typeof x.r !== 'object') return;
    if (!(e === u.id || approver || u.role === 'HR' || mine.includes(e))) return deny("You can't change this attendance record.");
    const previous = (s.A[d] || {})[e]; let record = { ...x.r };
    if (eq(previous, x.r)) return;
    if (!['P', 'A', 'L', 'PL'].includes(record.s)) return deny('Unknown attendance status.');
    for (const k of ['in', 'out']) if (k in record && !okHm(record[k])) delete record[k];
    if ('dn' in record) record.dn = Math.min(12, Math.max(1, Math.round(+record.dn || 1)));
    for (const k of ['pl', 'crs', 'pu']) if (k in record) record[k] = String(record[k] || '').slice(0, 120);
    /* your own attendance: check in and out today at the real time, or plan an on-duty day. Anything else is a correction request. */
    if (e === u.id && !isAdmin && !hr && u.role !== 'CEO') {
      const td = today(), now = officeNow().slice(11, 16), near = t => okHm(t) && Math.abs(toMin(t) - toMin(now)) <= 5 ? t : now;
      const duty = r => ({ od: 1, pl: r.pl || '', crs: r.crs || '', dn: r.dn || 1 });
      if (d < td) return deny('Past attendance needs approval. Use “Request correction” on the Attendance page.');
      if (d > td) {
        if (record.s !== 'PL' || (previous && previous.s !== 'PL')) return deny('Only an on-duty day can be planned ahead.');
        record = { s: 'PL', late: false, ...duty(record) };
      } else {
        if (record.s !== 'P') return deny('You can only check in or check out.');
        if (previous && previous.s === 'L') return deny('You are on approved leave today.');
        if (!previous || !previous.in) {
          if (!record.in) return deny('Check in first.');
          const od = record.od ? record : previous && previous.s === 'PL' ? previous : null, at = near(record.in);
          record = { s: 'P', in: at, late: !od && at > ((s.pol || {}).start || '10:00'), ...(od ? duty(od) : {}) };
        } else {
          if (previous.out || !record.out) return;
          const at = near(record.out);
          record = { ...previous, out: at, early: !previous.od && at < ((s.pol || {}).end || '19:00') };
        }
      }
    }
    const day = s.A[d] = s.A[d] || {};
    if (hasCheckout(previous) && record.s === 'P') {
      const canCorrect = e !== u.id || approver || hr;
      const explicitCorrection = canCorrect && x.previousOut === previous.out;
      if (!explicitCorrection && (!record.out || (!previous.ao && record.out !== previous.out))) {
        record.out = previous.out;
        record.early = previous.early;
        if (previous.ao) record.ao = previous.ao; else delete record.ao;
      }
    }
    if (previous && previous.checkoutReminder) record.checkoutReminder = 1; else delete record.checkoutReminder;
    for (const key of ['act', 'idl', 'idw']) {
      if (previous && key in previous) record[key] = previous[key]; else delete record[key];
    }
    if (!eq(previous, record)) { day[e] = record; ctx.changed = true; }
  });
};
