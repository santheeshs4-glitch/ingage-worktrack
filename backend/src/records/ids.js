'use strict';
/* New ids: numbers for people, tasks, leaves …, short texts for the rest. */
const crypto = require('crypto'), { S } = require('../data/state');
let lastId = 0; const numId = c => { let n = Math.max(Date.now(), lastId + 1); while ((S()[c] || []).some(x => +x.id === n)) n++; return lastId = n; };
const txtId = () => Date.now().toString(36) + crypto.randomBytes(4).toString('hex');

module.exports = { numId, txtId };
