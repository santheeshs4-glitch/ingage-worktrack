'use strict';
/* Who is online, and the live connection to open browsers. */
const { state, S } = require('../data/state');

/* live connection: tells open browsers the moment something changes and at the top of every minute, so calls and meetings ring on time even when the tab is in the background (browsers slow down background timers, but not network events) */
const streams = new Set();
const PRES_TTL = +process.env.PRES_TTL_MS || 45000, seen = {}, autoAway = {};
let lastPres = '';
function inCall(id) { return (S().K || []).some(k => k.st === 'Active' && (k.by === id || (k.r && k.r[id] && k.r[id].s === 'acc'))); }
function presenceMap() {
  const n = Date.now(), live = new Set([...streams].map(c => c.id)), out = {};
  S().E.forEach(e => { if (e.status !== 'Active') return; const id = e.id, on = live.has(id) || (seen[id] && n - seen[id] < PRES_TTL), m = (state.DB.pres || {})[id] || 'available';
    let c = 'o'; if (on && m !== 'offline') c = m === 'busy' ? 'b' : m === 'away' ? 'y' : inCall(id) ? 'c' : autoAway[id] ? 'y' : 'a';
    out[id] = c === 'o' ? ['o', seen[id] || 0] : [c, 0]; });
  return out;
}
function pushPres(force) { const sig = JSON.stringify(presenceMap()); if (force || sig !== lastPres) { lastPres = sig; bcast('pr', sig); } }
function bcast(ev, data) { for (const c of streams) { try { c.res.write('event: ' + ev + '\ndata: ' + (data == null ? '' : data) + '\n\n'); } catch (e) { streams.delete(c); } } } /* how long a call rings before it counts as missed */

module.exports = { streams, PRES_TTL, presenceMap, pushPres, bcast, seen, autoAway };
