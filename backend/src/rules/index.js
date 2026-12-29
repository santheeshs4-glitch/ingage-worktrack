'use strict';
/* What a person may save. Every change – from the pages or from the API – goes through applyPatch, one file per kind of record.
   P: { <kind>: { up: [records to add or change], del: [ids to remove] }, pol } · answers with the reasons for everything that was refused. */
const { BOSS } = require('../lib/constants'), { okId } = require('../lib/util');
const { state, S, subs } = require('../data/state'), { save } = require('../data/persist'), { notice } = require('../data/notice');

/* the order matters: people first, then what depends on them */
const RULES = [require('./people'), require('./tasks'), require('./projects'), require('./leave'), require('./attendance'), require('./corrections'), require('./notifications'), require('./chats'), require('./holidays'), require('./compoffs'), require('./meetings'), require('./calls'), require('./departments'), require('./appraisals'), require('./salaries'), require('./policy')];

function applyPatch(u, P, sid) {
  const s = S(), msgs = [], isAdmin = u.role === 'Admin';
  const ctx = {
    u, P, sid, s, isAdmin, hr: u.role === 'HR', boss: BOSS(u.role), mine: subs(u.id), approver: isAdmin || u.role === 'Manager' || u.role === 'CEO', pol: s.pol || {}, changed: false,
    deny: m => { if (!msgs.includes(m)) msgs.push(m); },
    list: (c, k) => ({ up: (P[c] && Array.isArray(P[c].up) ? P[c].up : []).filter(x => x && typeof x === 'object' && x[k] != null && (k !== 'id' || okId(x[k]))), del: P[c] && Array.isArray(P[c].del) ? P[c].del : [] }),
    put: (arr, k, inc) => { const i = arr.findIndex(x => x[k] == inc[k]); if (i < 0) arr.push(inc); else if (JSON.stringify(arr[i]) !== JSON.stringify(inc)) arr[i] = inc; else return; ctx.changed = true; },
    drop: (arr, k, key) => { const i = arr.findIndex(x => String(x[k]) === String(key)); if (i >= 0) { arr.splice(i, 1); ctx.changed = true; } },
    tell: (to, tx, how) => { if (!to || +to === u.id) return; notice(to, tx, how); ctx.changed = true; }
  };
  for (const rule of RULES) rule(ctx);
  if (ctx.changed) { state.DB.v++; save(); }
  return msgs;
}

module.exports = { applyPatch };
