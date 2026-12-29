'use strict';
/* The data while the server runs. state.DB is everything; S() the records; emp(id) one person. */
const state = { DB: null, dirty: false, store: null, gone: [] }; /* dirty: something changed · store: the database, if used · gone: people whose photo has to be deleted */

const S = () => state.DB.state;
const emp = id => S().E.find(e => e.id === +id);
function subs(id) { const out = [], q = [id]; while (q.length) { const x = q.shift(); S().E.forEach(e => { if (e.mgr === x && e.role !== 'Admin' && !out.includes(e.id)) { out.push(e.id); q.push(e.id); } }); } return out; }

module.exports = { state, S, emp, subs };
