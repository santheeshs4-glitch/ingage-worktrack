'use strict';
/* Leave and permission requests. Days and deductions are worked out here, never taken from the browser. */
const { weeklyOff, today, okYmd, okHm, eq, ids } = require('../lib/util');

module.exports = function leave(ctx) {
  const { s, u, deny, list, put, hr, approver, isAdmin, drop } = ctx;
  const pol = s.pol || {}, offs = Array.isArray(pol.off) ? pol.off : [0, 6];
  const leaveCharge = l => {
    if (!okYmd(l.from) || !okYmd(l.to) || l.to < l.from) return false;
    let days = 0; for (let d = new Date(l.from + 'T00:00:00'), e = new Date(l.to + 'T00:00:00'); d <= e; d.setDate(d.getDate() + 1)) if (!weeklyOff(d, offs)) days++;
    const on = today(), notice = pol.notice != null ? +pol.notice : 3, unpl = ['Casual Leave', 'Earned Leave'].includes(l.type) && Math.round((new Date(l.from + 'T00:00:00') - new Date(on + 'T00:00:00')) / 864e5) < notice;
    let chg = days; if (unpl) { if (new Date(l.from + 'T00:00:00').getDay() === 1) { const sat = new Date(l.from + 'T00:00:00'); sat.setDate(sat.getDate() - 2); chg = days + 1 + Number(weeklyOff(sat, offs)); } if (l.from === on) chg = Math.max(chg, 3); }
    l.days = days; l.chg = chg; l.unpl = unpl ? 1 : 0; return true;
  };
  /* days still free for a leave type in the leave year (1 Jan – 31 Dec) of the request; null = no limit */
  const leaveLeft = l => { const t = (pol.types || []).find(x => x.n === l.type); if (!t || !+t.q || t.co) return null;
    return +t.q - s.L.reduce((n, x) => n + (x.emp === u.id && x.id != l.id && x.type === l.type && x.st !== 'Rejected' && String(x.from).slice(0, 4) === String(l.from).slice(0, 4) ? +(x.chg || x.days) || 0 : 0), 0); };
  const leaveFits = l => { const left = leaveLeft(l); if (left === null || l.chg <= left) return true; deny('Only ' + Math.max(0, left) + ' day(s) of ' + l.type + ' left, but ' + l.chg + ' would be deducted. Choose fewer days or Loss of Pay.'); return false; };
  const ccList = (v, me) => ids(v).filter(i => i !== me && s.E.some(e => e.id === i && e.status === 'Active')).slice(0, 10);
  [['L', 'alt'], ['P', null]].forEach(([c, altk]) => {
    const arr = s[c], { up, del } = list(c, 'id');
    up.forEach(inc => {
      const ex = arr.find(x => x.id == inc.id);
      if (!ex) { if (+inc.emp !== u.id) return deny('You can only apply for yourself.'); inc.st = 'Pending'; delete inc.dS; delete inc.aS;
        if (altk) { delete inc.frm; delete inc.crt; if (!leaveCharge(inc)) return deny('Check the leave dates.'); if (!leaveFits(inc)) return; inc.cc = ccList(inc.cc, u.id); }
        else if (!okYmd(inc.date) || !okHm(inc.from) || !okHm(inc.to)) return deny('Check the permission date and times.'); else inc.mins = Math.max(0, +inc.mins || 0);
        return put(arr, 'id', inc); }
      const applicant = ex.emp === u.id, alt = altk && ex[altk] === u.id;
      const paper = altk && (hr || approver) && ex.emp !== u.id && eq(Object.assign({}, ex, { frm: 0, crt: 0 }), Object.assign({}, inc, { frm: 0, crt: 0 }));
      if (paper) { ex.frm = String(inc.frm || '').slice(0, 10); ex.crt = String(inc.crt || '').slice(0, 10); ctx.changed = true; return; }
      if (!applicant && !alt && !(approver && ex.emp !== u.id)) return deny("You can't change that request.");
      /* the covering colleague only accepts or rejects covering; whether the leave is approved is worked out here */
      if (alt && !approver) {
        const v = +inc.aS;
        if (ex.st !== 'Pending' || ex.aS || (v !== 1 && v !== -1)) { if (!eq(ex, inc)) deny('You can only accept or reject covering this leave.'); return; }
        ex.aS = v; ex.aBy = u.id; ex.aNote = String(inc.aNote || '').slice(0, 300); ex.by = u.id; ex.dat = today(); ex.note = ex.aNote;
        ex.st = v === -1 ? 'Rejected' : ex.dS === 1 ? 'Approved' : 'Pending'; ctx.changed = true; return;
      }
      if (applicant && !eq(ex, inc) && (ex.st !== 'Pending' || ex.aS || ex.dS)) return deny('This request has already been answered. Cancel it or apply again.');
      if (applicant) { if (inc.st === 'Approved' && ex.st !== 'Approved' || inc.dS !== ex.dS || inc.aS !== ex.aS) return deny("You can't approve your own request."); }
      if (altk) { /* paperwork is recorded only by HR / approvers; the days charged follow the dates */
        if (!(hr || approver) || ex.emp === u.id) { inc.frm = ex.frm; inc.crt = ex.crt; }
        if (applicant && ex.st === 'Pending' && inc.st === 'Pending') { if (!leaveCharge(inc)) return deny('Check the leave dates.'); if (!leaveFits(inc)) return; inc.cc = ccList(inc.cc, ex.emp); }
        else { inc.from = ex.from; inc.to = ex.to; inc.type = ex.type; inc.days = ex.days; inc.chg = ex.chg; inc.unpl = ex.unpl; inc.cc = ex.cc || []; }
        Object.keys(inc).forEach(k => { if (inc[k] === undefined) delete inc[k]; }); }
      if (!altk) { inc.date = ex.date; inc.from = ex.from; inc.to = ex.to; inc.mins = ex.mins; }
      inc.emp = ex.emp; put(arr, 'id', inc);
    });
    del.forEach(k => { const ex = arr.find(x => String(x.id) === String(k)); if (!ex) return; if (ex.emp === u.id ? ex.st === 'Pending' || isAdmin : approver) drop(arr, 'id', k); else deny('Only a pending request can be cancelled.'); });
  });
};
