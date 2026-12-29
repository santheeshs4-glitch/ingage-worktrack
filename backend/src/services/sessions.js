'use strict';
/* Signing in: sessions, passwords and the limit on wrong tries. */
const crypto = require('crypto');
const { DEMO } = require('../config');
const { save } = require('../data/persist');
const { state, emp } = require('../data/state');
const { mkHash, sha } = require('../lib/util');

/* Nobody may use the site with a password that was given to them: until they choose their own, the server accepts nothing else from them.
   WT_ALLOW_DEFAULT_PW=1 turns this off (used by the automatic tests only); --demo has it off too. */
const mustPw = u => !DEMO && process.env.WT_ALLOW_DEFAULT_PW !== '1' && !!(state.DB.auth[u.id] || {}).def;
function setPw(id, pw, def) { const salt = crypto.randomBytes(16).toString('hex'); state.DB.auth[id] = { salt, hash: mkHash(pw, salt), def: !!def }; }
function newSession(id, remember) {
  const tok = crypto.randomBytes(32).toString('hex');
  state.DB.sessions[sha(tok)] = { id, exp: Date.now() + (remember ? 30 : 1) * 864e5 }; save(); return tok;
}
function userOf(req) {
  const k = sidOf(req), s = k && state.DB.sessions[k]; if (!s) return null;
  if (s.exp < Date.now()) { delete state.DB.sessions[k]; return null; }
  const u = emp(s.id); return u && u.status === 'Active' ? u : null;
}
const sidOf = req => { const m = /(?:^|;\s*)sid=([a-f0-9]{64})/.exec(req.headers.cookie || ''); return m ? sha(m[1]) : ''; };
/* a changed password signs the person out everywhere else */
function endSessions(id, keep) { Object.keys(state.DB.sessions).forEach(k => { if (state.DB.sessions[k].id === id && k !== keep) delete state.DB.sessions[k]; }); }
const tries = new Map();
function limited(k) { const t = tries.get(k); return t && t.n >= 8 && Date.now() - t.t < 6e5; }
function fail(k) { const t = tries.get(k); if (!t || Date.now() - t.t > 6e5) tries.set(k, { n: 1, t: Date.now() }); else t.n++; }
setInterval(() => { const n = Date.now(); Object.keys(state.DB.sessions).forEach(k => { if (state.DB.sessions[k].exp < n) delete state.DB.sessions[k]; }); tries.forEach((v, k) => { if (n - v.t > 6e5) tries.delete(k); }); }, 36e5).unref();

module.exports = { mustPw, setPw, newSession, userOf, sidOf, endSessions, tries, limited, fail };
