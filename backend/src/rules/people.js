'use strict';
/* People: who may add, edit and remove them. */
const { state, emp } = require('../data/state');
const { HR_ROLES, ROLES, KNOWN_PW } = require('../lib/constants');
const { strip, same, mkHash, eq } = require('../lib/util');
const { setPw, endSessions } = require('../services/sessions');

module.exports = function people(ctx) {
  const { list, s, u, isAdmin, hr, deny, boss, mine, sid, drop } = ctx;
  const { up, del } = list('E', 'id');
  up.forEach(raw => {
    const id = +raw.id, ex = s.E.find(e => e.id === id), self = id === u.id; if (!id) return;
    if (!ex) {
      if (!isAdmin && !(hr && HR_ROLES.includes(raw.role))) return deny('Only an admin can add people.');
      const un = String(raw.u || '').trim(); if (!raw.name || !un) return deny('Name and username are required.');
      if (String(raw._pw || '').length < 6) return deny('Set a password for the new person (at least 6 characters).');
      if (s.E.some(e => String(e.u).toLowerCase() === un.toLowerCase())) return deny('That username is already taken.');
      const e = strip(raw); delete e.pv; e.id = id; e.u = un; e.role = ROLES.includes(raw.role) ? raw.role : 'Employee'; e.status = 'Active'; e.mgr = +raw.mgr || 0;
      s.E.push(e); setPw(id, String(raw._pw).slice(0, 100), true); ctx.changed = true; return;
    }
    const hrEdit = !isAdmin && !self && hr && HR_ROLES.includes(ex.role);
    const teamEdit = !isAdmin && !self && !hrEdit && ex.role !== 'Admin' && (hr || (boss && mine.includes(id)));
    if (!isAdmin && !self && !hrEdit && !teamEdit) return deny("You can't edit this person.");
    if ('mode' in raw && !['Onsite', 'Remote', 'Hybrid'].includes(raw.mode)) raw.mode = ex.mode || 'Onsite';
    if (teamEdit) { ['mode', 'work'].forEach(k => { if (k in raw && raw[k] !== ex[k]) { ex[k] = String(raw[k]).slice(0, 200); ctx.changed = true; } }); return; } /* only work mode and work focus */
    const inc = strip(raw); inc.id = id; if (ex.pv) inc.pv = ex.pv; else delete inc.pv; /* the photo version is set only by /api/photo */
    if (raw._pw) {
      const pw = String(raw._pw);
      if (pw.length < 6) return deny('Password must be at least 6 characters.');
      if (self) { const a = state.DB.auth[id]; if (!a || !same(mkHash(raw._cur || '', a.salt), a.hash)) return deny('Your current password is wrong.'); if (same(mkHash(pw, a.salt), a.hash)) return deny('Choose a new password that is different from the current one.');
        if (KNOWN_PW.includes(pw.toLowerCase()) || pw.toLowerCase() === String(ex.u).toLowerCase()) return deny('That password is too easy to guess. Choose another one.'); }
      setPw(id, pw.slice(0, 100), !self); endSessions(id, self ? sid : ''); ctx.changed = true;
    }
    if ('rt' in inc) inc.rt = String(inc.rt || '').slice(0, 40);
    if ('gm' in inc) { const g = /^https:\/\/meet\.google\.com\/[a-z0-9-]{3,40}$/.exec(String(inc.gm || '').trim().toLowerCase()); inc.gm = g ? g[0] : ''; }
    if (!isAdmin && !hrEdit) { ['phone', 'email', 'mode', 'work', 'gm'].forEach(k => { if (k in inc && inc[k] !== ex[k]) { ex[k] = String(inc[k]).slice(0, 200); ctx.changed = true; } }); return; }
    const un = String(inc.u || ex.u || '').trim(); inc.u = un;
    if (!un || s.E.some(e => e.id !== id && String(e.u).toLowerCase() === un.toLowerCase())) return deny('That username is already taken.');
    if (!ROLES.includes(inc.role) || (hrEdit && !HR_ROLES.includes(inc.role))) inc.role = ex.role;
    if (self) { inc.role = ex.role; inc.status = ex.status; }
    if (!eq(ex, inc)) { Object.keys(ex).forEach(k => delete ex[k]); Object.assign(ex, inc); ctx.changed = true; }
  });
  del.forEach(k => { if (!isAdmin || (emp(k) || {}).role === 'Admin' || +k === u.id) return deny("That person can't be removed."); drop(s.E, 'id', k); delete state.DB.auth[k]; s.AC = (s.AC || []).filter(c => c.emp !== +k); state.gone.push(k); });
};
