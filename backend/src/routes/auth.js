'use strict';
/* Signing in and out. */
const { MEET_URL } = require('../config'), { same, mkHash } = require('../lib/util'), { state, S } = require('../data/state'), { save } = require('../data/persist');
const { newSession, userOf, sidOf, limited, fail, tries, mustPw } = require('../services/sessions'), { seen } = require('../services/presence');
const { send, body, cookie } = require('../http/respond'), { api } = require('../http/handlers');
/* what the page needs to know about the person who signs in */
const who = u => ({ id: u.id, name: u.name, role: u.role, def: !!(state.DB.auth[u.id] || {}).def, must: mustPw(u), mb: MEET_URL });

module.exports = r => {
  r.post('/login', api(async (req, res) => {
    const b = await body(req), un = String(b.u || '').trim().toLowerCase(), pw = String(b.p || ''), key = (req.socket.remoteAddress || '') + '|' + un;
    if (limited(key)) return send(res, 429, { error: 'Too many attempts. Please wait a few minutes and try again.' });
    const e = S().E.find(x => String(x.u).toLowerCase() === un), a = e && state.DB.auth[e.id];
    const ok = a ? same(mkHash(pw, a.salt), a.hash) : (mkHash(pw, 'x'), false);
    if (!e || !ok) { fail(key); return send(res, 401, { error: 'Wrong username or password.' }); }
    if (e.status !== 'Active') return send(res, 403, { error: 'This account is inactive. Please contact your admin.' });
    tries.delete(key); const tok = newSession(e.id, !!b.remember);
    return send(res, 200, who(e), { 'Set-Cookie': cookie(tok, !!b.remember) });
  }));
  r.post('/logout', api(async (req, res) => { const k = sidOf(req); if (k && state.DB.sessions[k]) { delete state.DB.sessions[k]; save(); } send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) }); }));
  r.get('/me', api(async (req, res) => { const u = userOf(req); if (u) seen[u.id] = Date.now();
    send(res, 200, u ? who(u) : {}); }));
};
