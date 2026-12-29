'use strict';
/* The live connection, who is online, and the pages' own load (/state) and save (/sync). */
const { LIVE } = require('../config'), store = require('../data/stores'), { state } = require('../data/state'), { save } = require('../data/persist');
const { view } = require('../rules/view'), { saveChanges, tidyFiles } = require('../rules/save'), { userOf, sidOf } = require('../services/sessions');
const { streams, seen, autoAway, presenceMap, pushPres } = require('../services/presence'), { SEC, send, body } = require('../http/respond'), { signedIn, online } = require('../http/handlers');

module.exports = r => {
  /* live connection: the server tells the browser the moment something changes */
  r.get('/stream', (req, res) => { let who = null;
    store.run(req, { writeHead() {}, end() {}, headersSent: false }, async (rq, rs) => { who = userOf(rq); rs.writeHead(200); rs.end(); }).then(() => {
      if (!who) return send(res, 401, { error: 'Please sign in again.' });
      if (!LIVE) { res.writeHead(204, SEC); return res.end(); } /* no long-lived connections here: the page falls back to checking every few seconds */
      if (req.destroyed) return;
      seen[who.id] = Date.now(); res.writeHead(200, Object.assign({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', 'Connection': 'keep-alive', 'X-Accel-Buffering': 'no' }, SEC));
      res.write('retry: 3000\n\n'); const c = { res, id: who.id }; streams.add(c); pushPres();
      const mine = [...streams].filter(x => x.id === who.id); if (mine.length > 8) { try { mine[0].res.end(); } catch (e) {} streams.delete(mine[0]); }
      req.on('close', () => { streams.delete(c); pushPres(); }); }); });

  r.post('/presence', signedIn(async (req, res, u) => {
    const b = (await body(req)) || {};
    if (typeof b.s === 'string') { if (!['available', 'busy', 'away', 'offline'].includes(b.s)) return send(res, 400, { error: 'Unknown status.' }); if (b.s === 'available') delete state.DB.pres[u.id]; else state.DB.pres[u.id] = b.s; save(); }
    if (typeof b.auto === 'string') { if (b.auto === 'away') autoAway[u.id] = 1; else delete autoAway[u.id]; }
    pushPres(); return send(res, 200, { ok: true, pr: presenceMap(), ps: state.DB.pres[u.id] || 'available' });
  }, true));
  r.get('/state', signedIn((req, res, u) => { const v = req.query.v; send(res, 200, v !== undefined && +v === state.DB.v ? { same: true, ...online(u) } : { state: view(u), v: state.DB.v, ...online(u) }); }, true));
  r.post('/sync', signedIn(async (req, res, u) => {
    const b = await body(req), msgs = b && b.patch && typeof b.patch === 'object' ? saveChanges(u, b.patch, sidOf(req)) : [];
    await tidyFiles(); return send(res, 200, { state: view(u), v: state.DB.v, msgs, ...online(u) });
  }, true));
};
