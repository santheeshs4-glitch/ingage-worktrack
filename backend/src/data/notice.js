'use strict';
/* One notification, always made the same way. p/s: the page (and tab) it opens · ty: its look · k: a key so it is not shown twice. */
const crypto = require('crypto');
const { state } = require('./state');

function notice(to, tx, { p = '', s = '', ty = 'info', k = '', at = Date.now() } = {}) {
  state.DB.state.N.unshift({ id: crypto.randomBytes(6).toString('hex'), to: +to, tx, at, rd: 0, p, s, ty, k });
}

module.exports = { notice };
