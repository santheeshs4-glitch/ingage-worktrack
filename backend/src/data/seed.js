'use strict';
/* A new database, and one-time updates of older data. */
const fs = require('fs');
const { DEMO, EXTERNAL, DB_FILE, NODB } = require('../config');
const { save } = require('./persist');
const { state } = require('./state');
const { HOLIDAYS, DEFPW, TEAM, TEAM2, HOL2027, DEPTS } = require('../lib/constants');
const { today, clone } = require('../lib/util');
const { setPw } = require('../services/sessions');

function seed() {
  const j = today();
  state.DB = { v: 1, auth: {}, sessions: {}, state: { E: [], T: [], A: {}, PJ: [], L: [], P: [], N: [], C: [], H: clone(HOLIDAYS), CO: [], M: [], K: [],
    pol: { notice: 3, maxConsec: 5, sickCert: 2, start: '10:00', end: '19:00', off: [0, 6], v2: 1, types: [
      { n: 'Casual Leave', q: 12, d: 'Planned personal leave. Apply in advance.' },
      { n: 'Sick Leave', q: 12, d: 'Illness or medical care. Certificate needed for long absences.' },
      { n: 'Earned Leave', q: 15, d: 'Planned vacation. Apply at least 7 days ahead.' },
      { n: 'Emergency Leave', q: 3, d: 'Urgent situations. Can be applied the same day.' },
      { n: 'Compensatory Off', q: 0, co: 1, d: 'Earned by working on a holiday or weekend. Claim it in Leave, then take it as a day off within 90 days.' },
      { n: 'Loss of Pay', q: 0, d: 'Unpaid leave when the balance is used up.' }] } } };
  const add = (id, name, u, role, mgr, dept, desig) => {
    state.DB.state.E.push({ id, name, dept, desig, email: u + '@ingage.in', phone: '', mode: 'Onsite', work: '', u, role, mgr, status: 'Active', joined: j });
    setPw(id, DEFPW[role], true);
  };
  add(1, 'Admin', 'admin', 'Admin', 0, 'Operations', 'Administrator');
  if (DEMO) {
    add(2, 'Meera Manager', 'manager', 'Manager', 1, 'Operations', 'Manager');
    add(3, 'Prakash PM', 'program', 'Program Manager', 2, 'Development', 'Program Manager');
    add(4, 'Lakshmi Lead', 'lead', 'Team Lead', 3, 'Development', 'Team Lead');
    add(5, 'Eswar Employee', 'emp', 'Employee', 4, 'Development', 'Developer');
    add(6, 'Hema HR', 'hr', 'HR', 1, 'HR', 'HR Executive');
    add(7, 'Chandra CEO', 'ceo', 'CEO', 1, 'Operations', 'Chief Executive Officer');
  }
  save(true);
}
function seedTeam() {
  const E = state.DB.state.E, j = today();
  TEAM.forEach(([name, u, role, pw, dept, desig, boss, rt]) => {
    if (E.some(e => e.u === u)) return;
    const id = Math.max(0, ...E.map(e => e.id)) + 1, b = boss ? E.find(e => e.u === boss) : null;
    E.push(Object.assign({ id, name, dept, desig, email: u + '@ingage.in', phone: '', mode: 'Onsite', work: '', u, role, mgr: b ? b.id : 0, status: 'Active', joined: j }, rt ? { rt } : {}));
    setPw(id, pw, true);
  });
  state.DB.seeded = true; state.DB.org2 = true; save(true);
}
/* Once, on existing data: Admin becomes a separate system account outside the org chart, the CEO becomes the head,
   and the person who used the admin login (Sri Harsha) becomes VP under the CEO, keeping their tasks, chats and approvals.
   Sri Harsha now signs in as "sriharsha"; "admin" is the separate Admin account. Both keep the password the admin login had. */
function orgV2() {
  if (state.DB.org2) return; const E = state.DB.state.E, j = today(); let ch = false;
  const ceo = E.find(e => e.role === 'CEO' && e.status === 'Active'), a = E.find(e => e.role === 'Admin' && String(e.u).toLowerCase() === 'admin');
  if (a && a.name === 'Sri Harsha' && ceo && !E.some(e => String(e.u).toLowerCase() === 'sriharsha')) {
    const id = Math.max(0, ...E.map(e => e.id)) + 1;
    E.push({ id, name: 'Admin', dept: 'Operations', desig: 'System Administrator', email: 'admin@ingage.in', phone: '', mode: 'Onsite', work: '', u: 'admin', role: 'Admin', mgr: 0, status: 'Active', joined: j });
    if (state.DB.auth[a.id]) state.DB.auth[id] = clone(state.DB.auth[a.id]);
    a.u = 'sriharsha'; a.role = 'Manager'; a.rt = 'VP'; a.mgr = ceo.id;
    E.forEach(e => { if (e.mgr === a.id && e.id !== a.id) { if (e.role === 'CEO') e.mgr = 0; else if (e.role === 'HR') e.mgr = ceo.id; } }); /* the CEO is the head; HR reports to the CEO; everyone else who reported to Sri Harsha still does */
    if (!a.desig || a.desig === 'Administrator') a.desig = 'Vice President'; if (a.email === 'admin@ingage.in') a.email = 'sriharsha@ingage.in';
    ch = true; console.log('  Admin is now a separate account; Sri Harsha is VP (login: sriharsha, same password as before)');
  }
  /* nobody reports to a system Admin: the CEO is the head, HR reports to the CEO, others move to the VP */
  const admins = E.filter(e => e.role === 'Admin').map(e => e.id), vp = E.find(e => e.u === 'sriharsha' && e.status === 'Active');
  E.forEach(e => { if (e.role !== 'Admin' && admins.includes(e.mgr)) { e.mgr = e.role === 'CEO' ? 0 : e.role === 'HR' && ceo ? ceo.id : vp && vp.id !== e.id ? vp.id : ceo && ceo.id !== e.id ? ceo.id : 0; ch = true; } });
  if (ceo && ceo.mgr && admins.includes(ceo.mgr)) { ceo.mgr = 0; ch = true; }
  state.DB.org2 = true; if (ch) state.DB.v = (state.DB.v || 0) + 1; save(!EXTERNAL); /* written to disk straight away */
}
function ensureTeam2() {
  const E = state.DB.state.E, j = today(); let n = 0;
  TEAM2.forEach(([name, u, role, pw, dept, desig, boss]) => {
    if (E.some(e => e.u === u)) return;
    const id = Math.max(0, ...E.map(e => e.id)) + 1, b = E.find(e => e.u === boss) || E.find(e => e.u === 'jeyaram') || E.find(e => e.role === 'Admin');
    E.push({ id, name, dept, desig, email: u + '@ingage.in', phone: '', mode: 'Onsite', work: '', u, role, mgr: b ? b.id : 1, status: 'Active', joined: j });
    setPw(id, pw, true); n++;
  });
  if (n) { state.DB.v = (state.DB.v || 0) + 1; save(true); console.log('  Added ' + n + ' team member(s): Bhargavi, Pradeepa, Pooja V, Selvakumar, Visnupriya'); }
}
function normalize() { state.DB.sessions = state.DB.sessions || {}; state.DB.auth = state.DB.auth || {}; if (state.DB.state) { ensureCols(); if (EXTERNAL && state.DB.seeded) orgV2(); } if (!Array.isArray(state.DB.state.H)) { state.DB.state.H = clone(HOLIDAYS); state.DB.v = (state.DB.v || 0) + 1; } if (!Array.isArray(state.DB.state.CO)) state.DB.state.CO = []; if (!Array.isArray(state.DB.state.M)) state.DB.state.M = []; if (!Array.isArray(state.DB.state.K)) state.DB.state.K = []; state.DB.pres = state.DB.pres || {}; const ty = state.DB.state.pol && state.DB.state.pol.types; if (Array.isArray(ty) && !ty.some(t => t.co || t.n === 'Compensatory Off')) { const i = ty.findIndex(t => t.n === 'Loss of Pay'); ty.splice(i < 0 ? ty.length : i, 0, { n: 'Compensatory Off', q: 0, co: 1, d: 'Earned by working on a holiday or Sunday. Claim it in Leave, then take it as a day off within 90 days.' }); state.DB.v = (state.DB.v || 0) + 1; } }
function load() {
  try { state.DB = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); normalize(); }
  catch (e) { if (fs.existsSync(DB_FILE)) { fs.copyFileSync(DB_FILE, DB_FILE + '.corrupt-' + Date.now()); console.error('db.json unreadable — backed up and starting fresh'); } seed(); }
}
function ensureCols() { const st = state.DB.state;
  const babu = (st.E || []).find(e => e.u === 'babu' && e.role === 'Manager');
  if (babu && (!babu.rt || babu.rt.trim() === 'Manager')) {
    babu.rt = 'General Manager';
    if (babu.desig === 'Manager') babu.desig = 'General Manager';
    state.DB.v = (state.DB.v || 0) + 1;
    save(true);
  }
  if (Array.isArray(st.H)) { let id = Math.max(0, ...st.H.map(h => +h.id || 0)), add = 0;
    HOL2027.forEach(([d, n, t, rr]) => { if (!st.H.some(h => h.d === d && String(h.n).toLowerCase() === n.toLowerCase())) { st.H.push({ id: ++id, d, n, t, r: rr }); add++; } });
    if (add) state.DB.v = (state.DB.v || 0) + 1; }
  /* once: the company leave policy (office 10 AM – 7 PM, Saturday + Sunday off, 3 days notice, certificate for sick leave over 2 days) */
  if (st.pol && !st.pol.v2) { Object.assign(st.pol, { notice: 3, sickCert: 2, start: st.pol.start || '10:00', end: st.pol.end || '19:00', off: [0, 6], v2: 1 });
    (st.pol.types || []).forEach(t => { if (t.co) t.d = 'Earned by working on a holiday or weekend. Claim it in Leave, then take it as a day off within 90 days.'; else if (t.n === 'Casual Leave') t.d = 'Planned personal leave (personal work, bank visits). Apply at least 3 days in advance.'; else if (t.n === 'Earned Leave') t.d = 'Planned vacation. Apply at least 3 days in advance.'; else if (t.n === 'Sick Leave') t.d = 'Call your reporting manager in the morning, then confirm by email. Over 2 days needs a medical certificate.'; });
    state.DB.v = (state.DB.v || 0) + 1; }
  if (!Array.isArray(st.AC)) st.AC = []; if (!Array.isArray(st.APR)) st.APR = []; if (!Array.isArray(st.SAL)) st.SAL = [];
  if (!Array.isArray(st.DPT)) { const names = DEPTS.slice(); (st.E || []).forEach(e => { if (e.dept && !names.includes(e.dept)) names.push(e.dept); }); st.DPT = names.map((n, i) => ({ id: 'd' + (i + 1), n, head: 0, d: '' })); state.DB.v = (state.DB.v || 0) + 1; } }
function prepare() { ensureCols(); if (!DEMO && state.DB.state.E.length > 1) orgV2(); state.DB.pres = state.DB.pres || {}; if (!DEMO && !state.DB.seeded && state.DB.state.E.length <= 1) seedTeam(); if (!DEMO) ensureTeam2(); }
if (!EXTERNAL && !NODB) { load(); prepare(); }

module.exports = { seed, seedTeam, orgV2, ensureTeam2, normalize, load, ensureCols, prepare };
