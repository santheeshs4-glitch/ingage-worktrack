'use strict';
/* Things that happen by themselves: missed calls, forgotten check-outs, reminders. */
const { RING_MS } = require('../config');
const { notice } = require('../data/notice');
const { save } = require('../data/persist');
const { state, S, emp } = require('../data/state');
const { today, officeNow } = require('../lib/util');

function missCall(k, n) {
  k.st = 'Missed'; k.end = n;
  (k.to || []).forEach(i => { if (k.r && k.r[i]) return; notice(i, 'Missed call from ' + ((emp(k.by) || {}).name || 'someone'), { at: n, p: 'calls', ty: 'call', k: 'mc:' + k.id }); });
}
function autoCheckout() {
  const s = S(), td = today(); let ch = false;
  Object.keys(s.A || {}).forEach(d => { if (d >= td) return; const day = s.A[d] || {}; Object.keys(day).forEach(id => { const r = day[id]; if (r && r.s === 'P' && r.in && !r.out) { r.out = '23:59'; r.ao = 1; r.early = false; delete r.brk; ch = true; } }); });
  return ch;
}
function checkoutReminders(at) {
  const s = S(), clock = officeNow(at), date = clock.slice(0, 10);
  const reminder = s.pol && s.pol.checkoutReminder === '19:30' ? '19:30' : '19:00';
  if (clock.slice(11, 16) < reminder) return false;
  let changed = false;
  for (const [id, record] of Object.entries(s.A[date] || {})) {
    if (record.s !== 'P' || !record.in || record.out || record.checkoutReminder || (emp(id) || {}).status !== 'Active') continue;
    record.checkoutReminder = 1;
    notice(id, 'You are still checked in. Please check out when you finish work.', { at, p: 'att', ty: 'warn', k: 'checkout:' + date });
    changed = true;
  }
  return changed;
}
function sweepCalls() {
  const s = S(), n = Date.now(); let ch = autoCheckout(); if (checkoutReminders(n)) ch = true; s.K = s.K || [];
  s.K.forEach(k => {
    if (k.st === 'Ringing' && n - k.at > RING_MS) { missCall(k, n); ch = true; }
    else if (k.st === 'Active' && n - (k.ac || k.at) > 6 * 36e5) { k.st = 'Ended'; k.end = n; ch = true; }
  });
  const keep = s.K.filter(k => n - k.at < 30 * 864e5); if (keep.length !== s.K.length) { s.K = keep; ch = true; }
  if (s.K.length > 3000) { s.K.sort((a, b) => b.at - a.at); s.K.length = 3000; ch = true; }
  if (s.N.length > 4000) s.N.length = 4000;
  if (ch) { state.DB.v++; save(); }
}

module.exports = { missCall, sweepCalls };
