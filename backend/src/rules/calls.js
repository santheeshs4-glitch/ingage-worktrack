'use strict';
/* Calls. Ring and answer times are stamped here. */
const crypto = require('crypto');
const { MEET_URL } = require('../config');
const { httpLink, ids } = require('../lib/util');
const { missCall } = require('../services/housekeeping');

module.exports = function calls(ctx) {
  const { list, s, u, deny, put } = ctx;
  const { up } = list('K', 'id'), K = s.K = s.K || [];
  up.forEach(raw => {
    const ex = K.find(k => String(k.id) === String(raw.id));
    if (!ex) {
      const to = ids(raw.to).filter(i => i !== u.id && s.E.some(e => e.id === i && e.status === 'Active'));
      if (!to.length) return deny('Choose someone to call.');
      if (K.some(k => k.by === u.id && k.st === 'Ringing')) return deny('You are already calling someone.');
      return put(K, 'id', { id: String(raw.id).slice(0, 40), by: u.id, to, vid: raw.vid ? 1 : 0, link: httpLink(raw.link) || MEET_URL + 'InGage-Call-' + crypto.randomBytes(8).toString('hex'), ch: String(raw.ch || '').slice(0, 60), at: Date.now(), st: 'Ringing', r: {}, ac: 0, end: 0 });
    }
    const caller = ex.by === u.id, callee = (ex.to || []).includes(u.id);
    if (!caller && !callee) return deny("You can't change that call.");
    const nx = Object.assign({}, ex, { r: Object.assign({}, ex.r) }), n = Date.now(), ans = raw.r && raw.r[u.id] && raw.r[u.id].s;
    if (callee && !nx.r[u.id] && (ans === 'acc' || ans === 'dec') && (ex.st === 'Ringing' || ex.st === 'Active')) {
      nx.r[u.id] = { s: ans, at: n };
      if (ans === 'acc' && ex.st === 'Ringing') { nx.st = 'Active'; nx.ac = n; }
      else if (ex.st === 'Ringing' && ex.to.every(i => nx.r[i] && nx.r[i].s === 'dec')) { nx.st = 'Declined'; nx.end = n; }
    }
    if (raw.st === 'Ended') {
      if (ex.st === 'Ringing' && caller) missCall(nx, n);
      else if (ex.st === 'Active' && (caller || (callee && ex.to.length === 1))) { nx.st = 'Ended'; nx.end = n; }
    }
    put(K, 'id', nx);
  });
};
