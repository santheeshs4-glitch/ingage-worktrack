'use strict';
/* The data is kept in Supabase / Postgres (DATABASE_URL). Until that is connected, in the file data/db.json. */
const { KIND } = require('../../config'), { state } = require('../state');
let store;
if (KIND === 'postgres') state.store = store = require('./postgres');
else { store = { run: (req, res, handler) => handler(req, res) }; require('../seed'); /* reads data/db.json, or makes a new one */ }
module.exports = store;
