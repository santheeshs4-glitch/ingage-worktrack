'use strict';
/* Saving: to data/db.json, or (Supabase / Postgres) by the store at the end of the request. */
const fs = require('fs');
const { EXTERNAL, NODB, DATA, DB_FILE } = require('../config');
const { state } = require('./state');
const { bcast } = require('../services/presence');

let bt = 0; /* the short wait before open browsers are told */
if (!EXTERNAL && !NODB) fs.mkdirSync(DATA, { recursive: true });
let st = 0;
function save(now) {
  state.dirty = true; if (EXTERNAL) return; /* database mode: written at the end of the request */
  if (!bt) bt = setTimeout(() => { bt = 0; bcast('v', state.DB.v); }, 40);
  const w = () => { st = 0; const t = DB_FILE + '.tmp'; fs.writeFileSync(t, JSON.stringify(state.DB)); fs.renameSync(t, DB_FILE); };
  if (now) { clearTimeout(st); return w(); }
  if (!st) st = setTimeout(w, 250);
}

module.exports = { save };
