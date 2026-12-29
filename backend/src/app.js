'use strict';
/* The web server (Express): the pages from the frontend folder, and the /api addresses. */
const express = require('express'), compression = require('compression');
const { SEC, send } = require('./http/respond');

const app = express();
app.disable('x-powered-by'); app.disable('etag');
app.use(compression({ filter: (req, res) => !/event-stream/.test(String(res.getHeader('Content-Type'))) && compression.filter(req, res) })); /* the live connection must not wait in a buffer */
app.use('/api', require('./routes'));
app.use(require('./http/frontend'));
app.use((req, res) => { res.writeHead(404, SEC); res.end('Not found'); });
app.use((err, req, res, next) => { if (!err.status || err.status >= 500) console.error(err); send(res, err.status || 500, { error: err.status ? 'Bad request.' : 'Something went wrong on the server.' }); });

module.exports = app;
