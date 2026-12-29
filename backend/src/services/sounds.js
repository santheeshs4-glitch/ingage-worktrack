'use strict';
/* Own alert sounds from the sounds folder. */
const fs = require('fs');
const path = require('path');
const { SOUND_KEYS, SOUND_TYPES, SOUNDS } = require('../config');

function soundFiles() { const out = {}; Object.keys(SOUND_KEYS).forEach(k => { for (const ext of Object.keys(SOUND_TYPES)) { const f = SOUND_KEYS[k] + '.' + ext; try { if (fs.statSync(path.join(SOUNDS, f)).isFile()) { out[k] = '/sounds/' + f; break; } } catch (e) {} } }); return out; }

module.exports = { soundFiles };
