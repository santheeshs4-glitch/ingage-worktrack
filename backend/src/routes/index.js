'use strict';
/* All /api addresses. */
const express = require('express'), { KIND, NODB } = require('../config'), { send } = require('../http/respond'), { signedIn } = require('../http/handlers');
const r = express.Router();

r.get('/health', (req, res) => send(res, 200, { ok: true, storage: KIND }));
r.use((req, res, next) => NODB ? send(res, 503, { error: 'The database is not connected yet. In Vercel, set DATABASE_URL to your Supabase connection string (see README).' })
  : req.method !== 'GET' && req.headers['x-requested-with'] !== 'wt' ? send(res, 403, { error: 'Forbidden.' }) : next());

require('./auth')(r);
require('./live')(r);
require('./media')(r);
require('./records')(r); /* one address per kind of record: /api/people, /api/tasks, /api/leaves … */
r.use(signedIn((req, res) => send(res, 404, { error: 'Not found.' })));

module.exports = r;
