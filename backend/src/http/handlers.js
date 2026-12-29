'use strict';
/* Wraps every /api address: load, do the work, save, and only then answer. */
const store = require('../data/stores'), { state } = require('../data/state'), { send } = require('./respond');
const { userOf } = require('../services/sessions'), { seen, presenceMap } = require('../services/presence'), { sweepCalls } = require('../services/housekeeping');

const api = handler => (req, res) => store.run(req, res, async (rq, rs) => {
  try { await handler(rq, rs); }
  catch (e) { if (e && e.code && e.msg) return send(rs, e.code, { error: e.msg }); console.error(e); try { send(rs, 500, { error: 'Something went wrong on the server.' }); } catch (_) {} }
});
const signedIn = (handler, sweep) => api(async (req, res) => {
  const u = userOf(req); if (!u) return send(res, 401, { error: 'Please sign in again.' });
  seen[u.id] = Date.now(); if (sweep) sweepCalls(); return handler(req, res, u);
});
const online = u => ({ t: Date.now(), pr: presenceMap(), ps: state.DB.pres[u.id] || 'available' });

module.exports = { api, signedIn, online };
