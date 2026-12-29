'use strict';
/* What can be sent for every kind of record, and what a new or changed record looks like. Who may do it is decided in rules/. */
const crypto = require('crypto');
const { MEET_URL } = require('../config'), { clone, today, nowText, weeklyOff, toMin } = require('../lib/util'), { S, emp } = require('../data/state'), { FIELDS } = require('../data/fields');
const { bad, files, parse, SPECIAL } = require('./input'), { numId, txtId } = require('./ids');

const nm = id => (emp(id) || {}).name || 'Someone', active = id => { const e = emp(id); return !!e && e.status === 'Active'; };
const approvers = l => S().E.filter(e => e.status === 'Active' && ['Admin', 'Manager', 'CEO'].includes(e.role) && e.id !== l.emp).map(e => e.id);

/* status changes of a task do the same as the buttons on the pages */
const NEXT = { Pending: ['Accepted', 'Rejected', 'In Progress'], Accepted: ['In Progress', 'On Hold', 'Completed'], 'In Progress': ['On Hold', 'Completed'], 'On Hold': ['Accepted', 'In Progress'], Completed: ['In Progress'], Approval: ['Accepted', 'Rejected'], Rejected: ['Approval'] };
function taskChange(u, t, v, tell) {
  const old = clone(t), to = v.st, doer = t.emp === u.id || (t.sup || []).includes(u.id); delete v.st;
  if (v.fl) v.fl = files(v.fl, t.fl, u); if (v.dl) v.dl = files(v.dl, t.dl, u);
  if ('pr' in v) { if (!doer) bad('Only the person doing the task can change its progress.', 403); if (v.pr < 0 || v.pr > 100) bad('progress must be from 0 to 100'); }
  const moved = 'emp' in v && v.emp !== t.emp; Object.assign(t, v);
  if (moved) { if (to && to !== 'Pending') bad('A task given to someone else starts as Pending.');
    Object.assign(t, { st: 'Pending', rej: '', rr: '', pr: 0, by: u.id, hp: '', hw: '', ev: { as: nowText() } }); delete t.self; delete t.ap; return t; }
  if (!to || to === old.st) return t;
  if (!(NEXT[old.st] || []).includes(to)) bad('A task that is "' + old.st + '" can only become: ' + (NEXT[old.st] || []).join(', ') + '.');
  const ev = t.ev = { ...t.ev }, now = nowText(); t.st = to;
  if (old.st === 'Approval') { if (t.ap !== u.id && u.role !== 'Admin') bad('Only the approver can decide this.', 403); if (to === 'Accepted') { t.by = u.id; t.rej = ''; ev.ac = now; } }
  else if (old.st === 'Completed') { if (doer) bad('Only a manager can reopen a task.', 403); if (!v.rr) bad('reopenReason is needed.'); t.pr = 80; delete ev.dn; }
  else if (!doer) bad('Only the person doing the task can change its status.', 403);
  else if (to === 'Accepted' && old.st === 'Pending') ev.ac = now;
  else if (to === 'On Hold') { if (!v.hw) bad('holdReason is needed.'); t.hp = old.st; ev.hd = now; }
  else if (old.st === 'On Hold') { t.hp = ''; t.hw = ''; ev.rz = now; }
  else if (to === 'In Progress') { ev.ac = ev.ac || now; ev.st = now; t.pr = Math.max(+t.pr || 0, 10); }
  else if (to === 'Completed') { if (t.req && !(t.dl || []).length) bad('This task needs a file: send completedFiles.'); t.pr = 100; t.rr = ''; ev.dn = now; }
  else if (to === 'Approval') { t.rej = ''; t.ev = { as: now }; }
  if (to === 'Rejected') { if (!v.rej) bad('rejectReason is needed.'); ev.rj = now; }
  const other = doer && old.st !== 'Approval' ? (to === 'Approval' ? t.ap : t.by) : t.emp, why = to === 'Rejected' ? t.rej : to === 'On Hold' ? t.hw : old.st === 'Completed' ? t.rr : '';
  tell(other, u.name + ' changed the task “' + t.title + '” to ' + to + (why ? ': ' + why : ''), other === t.emp ? 'my' : 'tasks', '', ['Rejected', 'On Hold'].includes(to) ? 'warn' : 'ok'); return t;
}
/* leave: the alternative and an approver both have to accept */
function leaveDecide(u, l, v, tell) {
  if (l.st !== 'Pending') bad('This request has already been answered.'); if (!['Approved', 'Rejected'].includes(v.st)) bad('status must be Approved or Rejected');
  const alt = l.alt === u.id && !l.aS, yes = v.st === 'Approved', x = yes ? 1 : -1, note = v.note || '', what = l.type + ' (' + l.from + (l.to !== l.from ? ' → ' + l.to : '') + ')';
  Object.assign(l, alt ? { aS: x, aBy: u.id, aNote: note } : { dS: x, dBy: u.id, dNote: note }, { by: u.id, dat: today(), note, st: !yes ? 'Rejected' : (alt || l.aS === 1) && (!alt || l.dS === 1) ? 'Approved' : 'Pending' });
  tell(l.emp, 'Your ' + what + (l.st === 'Approved' ? ' is fully approved' : ' was ' + (yes ? 'approved' : 'rejected') + ' by ' + u.name + ' (' + (alt ? 'alternative' : 'approver') + ')' + (yes ? ' – waiting for the other approval' : '')) + (note ? ': ' + note : ''), 'leave', 'hist', yes ? 'ok' : 'warn');
  if (l.alt && l.alt !== u.id && l.st !== 'Pending') tell(l.alt, l.st === 'Approved' ? 'Leave approved – you are covering for ' + nm(l.emp) + ' from ' + l.from : u.name + ' rejected ' + nm(l.emp) + '\'s leave – you no longer need to cover', 'leave', 'bal', 'info');
  return l;
}
const decide = (u, x, v) => { if (!['Approved', 'Rejected'].includes(v.st)) bad('status must be Approved or Rejected'); if (x.st !== 'Pending') bad('This request has already been answered.'); return Object.assign(x, v); };

/* make: a new record from the values sent · edit: the record with the values changed · nothing = not possible */
const R = {
  E: { send: 'name:s! username:s! password:s! role:s roleTitle:s department:s designation:s email:s phone:s workMode:s workFocus:s managerId:n status:s joined:d googleMeet:s', also: 'currentPassword:s', del: 1,
    make: (u, v) => ({ id: numId('E'), rt: '', dept: '', desig: v.rt || v.role || 'Employee', email: '', phone: '', mode: 'Onsite', work: '', role: 'Employee', mgr: 0, status: 'Active', joined: today(), ...v }),
    edit: (u, x, v) => { if ('status' in v && !['Active', 'Inactive'].includes(v.status)) bad('status must be Active or Inactive'); return Object.assign(x, v); } },
  T: { send: 'title:s! project:s! assignedTo:n! dueDate:d! priority:s estimatedHours:n instructions:s supportingIds:a fileRequired:b files:f selfAssigned:b approverId:n', also: 'status:s progress:n note:s completedFiles:f rejectReason:s reopenReason:s holdReason:s reassignReason:s', del: 1,
    make: (u, v, tell) => { if (!v.title) bad('title is needed'); if (v.due < today()) bad("The due date can't be in the past."); if (!S().PJ.some(p => p.n === v.project)) bad('There is no project called "' + v.project + '".'); if (!active(v.emp)) bad('assignedTo: that person was not found.');
      if (v.self && v.emp !== u.id) bad('selfAssigned is only for work you give yourself.');
      const t = { kind: 'p', pri: 'Medium', pr: 0, hrs: 8, inst: '', dl: [], req: 0, note: '', rr: '', rej: '', ev: { as: nowText() }, sup: [], ...v, id: numId('T'), by: v.self ? v.ap : u.id, st: 'Pending', fl: files(v.fl || [], [], u) }; if (!v.self) { delete t.self; delete t.ap; }
      if (v.self) tell(v.ap, u.name + ' asks you to approve their own task: ' + t.title + ' (due ' + t.due + ')', 'tasks', '', 'warn'); else { tell(t.emp, u.name + ' assigned you a task: ' + t.title + ' (due ' + t.due + ')', 'my', '', 'task'); t.sup.forEach(i => i !== t.emp && active(i) && tell(i, u.name + ' added you as supporting person on “' + t.title + '”', 'my', '', 'task')); }
      return t; }, edit: taskChange },
  A: { send: 'employeeId:n! date:d! status:s checkIn:t checkOut:t onDuty:b place:s course:s dayNumber:n' },
  AC: { send: 'date:d! checkIn:t! checkOut:t reason:s! onDuty:b place:s course:s dayNumber:n', edits: 'status:s note:s', del: 1, make: (u, v) => ({ ...v, id: txtId(), emp: u.id }), edit: decide },
  PJ: { send: 'name:s! description:s dueDate:d department:s memberIds:a', del: 1, make: (u, v) => { if (S().PJ.some(p => p.n.toLowerCase() === v.n.toLowerCase())) bad('That project already exists.', 409); return { d: '', due: '', dept: '', mem: [], ...v, by: u.id }; },
    edit: (u, x, v) => { const was = x.n; Object.assign(x, v); if (x.n !== was) x.ro = was; return x; } },
  L: { send: 'type:s! fromDate:d! toDate:d reason:s! alternativeId:n! ccIds:a', also: 'status:s note:s formReceivedOn:d certificateReceivedOn:d', del: 1,
    make: (u, v, tell) => { const l = { aS: 0, dS: 0, by: 0, dat: '', note: '', cc: [], ...v, to: v.to || v.from, id: numId('L'), emp: u.id, st: 'Pending', at: today() }; leaveOk(u, l);
      tell(l.alt, 'Cover request – please accept or reject: ' + u.name + ' chose you to cover their leave (' + l.from + (l.to !== l.from ? ' → ' + l.to : '') + ')', 'leave', 'bal', 'info');
      approvers(l).forEach(i => tell(i, u.name + ' applied for ' + l.type + ' (' + l.from + (l.to !== l.from ? ' → ' + l.to : '') + ')', 'leave', 'appr', 'leave')); return l; },
    edit: (u, l, v, tell) => { const paper = Object.keys(v).every(k => k === 'frm' || k === 'crt'); if (paper) return Object.assign(l, v);
      if (l.emp === u.id) { if ('st' in v || 'note' in v || 'frm' in v || 'crt' in v) bad("You can't approve your own request.", 403); Object.assign(l, v); leaveOk(u, l); return l; }
      if (!('st' in v) || Object.keys(v).some(k => k !== 'st' && k !== 'note')) bad('Send only status (Approved or Rejected) and note.'); return leaveDecide(u, l, v, tell); } },
  P: { send: 'date:d! fromTime:t! toTime:t! reason:s!', edits: 'status:s note:s', del: 1,
    make: (u, v, tell) => { const mins = v.from && v.to ? toMin(v.to) - toMin(v.from) : 0; if (!v.date || v.date < today()) bad('Permission cannot be in the past.'); if (mins <= 0) bad('End time must be after start time.'); if (mins > 120) bad('Permission can be at most 2 hours.'); if (!v.reason) bad('reason is needed');
      if (off(v.date)) bad('That day is the weekly off. Choose a working day.'); if (S().P.filter(p => p.emp === u.id && p.st !== 'Rejected' && p.date.slice(0, 7) === v.date.slice(0, 7)).length >= 2) bad('You already have 2 permissions this month.');
      const p = { ...v, id: numId('P'), emp: u.id, mins, st: 'Pending', at: today(), by: 0, dat: '', note: '' }; approvers(p).forEach(i => tell(i, u.name + ' asked for permission on ' + p.date + ' (' + p.from + '–' + p.to + ')', 'leave', 'appr', 'leave')); return p; },
    edit: (u, p, v, tell) => { decide(u, p, v); Object.assign(p, { by: u.id, dat: today() }); tell(p.emp, 'Your permission on ' + p.date + ' (' + p.from + '–' + p.to + ') was ' + p.st.toLowerCase() + ' by ' + u.name + (p.note ? ': ' + p.note : ''), 'leave', 'perm', p.st === 'Approved' ? 'ok' : 'warn'); return p; } },
  CO: { send: 'workedOn:d! days:n reason:s employeeId:n', edits: 'status:s note:s', del: 1, make: (u, v) => ({ days: 1, why: '', emp: u.id, ...v, id: numId('CO') }), edit: decide },
  H: { send: 'date:d! name:s! type:s optional:b', del: 1, make: (u, v) => { if (S().H.some(h => h.d === v.d && h.n.toLowerCase() === v.n.toLowerCase())) bad('That holiday already exists.', 409); return { t: 'Festival', r: 0, ...v, id: numId('H') }; } },
  N: { send: 'toId:n! text:s!', edits: 'read:b', del: 1, quiet: 1, make: (u, v) => { if (!active(v.to)) bad('toId: that person was not found.'); return { ...v, id: txtId(), p: '', s: '', ty: 'info', k: '' }; } },
  C: { send: 'type:s! memberIds:a! name:s', edits: 'name:s memberIds:a pinnedMessageIds:l read:b muted:b favourite:b', del: 1,
    make: (u, v) => { const m = [...new Set([u.id, ...v.m])], at = Date.now(), base = { m, by: u.id, msgs: [], rd: {}, lat: at, at }; if (m.some(i => !active(i))) bad('memberIds: someone was not found.');
      if (v.t === 'dm') { if (m.length !== 2) bad('A direct chat needs exactly one other person.'); const id = 'dm' + Math.min(...m) + '_' + Math.max(...m); if (S().C.some(c => c.id === id)) bad('That chat already exists: ' + id, 409); return { id, t: 'dm', ...base }; }
      if (v.t !== 'group') bad('type must be dm or group'); if (!v.n) bad('name is needed'); return { id: txtId(), t: 'group', n: v.n, ...base }; },
    edit: (u, c, v) => { for (const [k, f] of [['muted', 'mu'], ['favourite', 'fv']]) if (k in v) { c[f] = { ...c[f] }; if (v[k]) c[f][u.id] = 1; else delete c[f][u.id]; delete v[k]; } if (v.read) c.rd = { ...c.rd, [u.id]: Date.now() }; delete v.read; return Object.assign(c, v); } },
  M: { send: 'title:s! date:d! startTime:t! invitedIds:a! minutes:n link:s note:s', also: 'status:s join:b', del: 1,
    make: (u, v) => { if (v.d < today()) bad("The meeting can't be in the past."); return { dur: 30, note: '', ...v, link: v.link || MEET_URL + 'InGage-Meeting-' + crypto.randomBytes(8).toString('hex'), id: txtId() }; },
    edit: (u, m, v) => { if (v.join) m.j = { ...m.j, [u.id]: 1 }; delete v.join; if ('st' in v && !['Scheduled', 'Cancelled'].includes(v.st)) bad('status must be Scheduled or Cancelled'); return Object.assign(m, v); } },
  K: { send: 'calledIds:a! video:b link:s chatId:s', edits: 'answer:s status:s', make: (u, v) => ({ ...v, id: txtId() }),
    edit: (u, k, v) => { if ('answer' in v) { if (!['accept', 'decline'].includes(v.answer)) bad('answer must be accept or decline'); k.r = { ...k.r, [u.id]: { s: v.answer === 'accept' ? 'acc' : 'dec' } }; } if ('st' in v) { if (v.st !== 'Ended') bad('status can only be changed to Ended'); k.st = 'Ended'; } return k; } },
  DPT: { send: 'name:s! headId:n description:s', del: 1, make: (u, v) => ({ head: 0, d: '', ...v, id: 'd' + txtId() }) },
  APR: { send: 'employeeId:n! period:s! rating:n! goals:s strengths:s improvements:s comments:s status:s', del: 1, make: (u, v) => ({ st: 'Draft', ...v, id: txtId() }) },
  SAL: { send: 'employeeId:n! gross:n basic:n hra:n otherAllowance:n pf:n tax:n otherDeductions:n', edits: 'gross:n basic:n hra:n otherAllowance:n pf:n tax:n otherDeductions:n', del: 1, make: (u, v) => { if ((S().SAL || []).some(x => +x.id === v.id)) bad('That person already has a salary record. Use PATCH.', 409); return v; } },
  pol: { edits: 'noticeDays:n maxCasualDays:n certificateAfterDays:n officeStart:t officeEnd:t checkoutReminder:t leaveTypes:y',
    edit: (u, p, v) => { if (v.types) { for (const y of v.types) { const t = p.types.find(x => x.n === y.name); if (!t) bad('There is no leave type called "' + y.name + '".'); t.q = +y.daysPerYear; } delete v.types; } Object.assign(p, v); if (!p.start || !p.end || p.start >= p.end) bad('Office start must be before office end.'); return p; } }
};
function off(d) { const pol = S().pol || {}; return weeklyOff(new Date(d + 'T00:00:00'), Array.isArray(pol.off) ? pol.off : [0, 6]); }
function leaveOk(u, l) {
  const pol = S().pol || {}, clash = x => x.st !== 'Rejected' && !(l.to < x.from || l.from > x.to);
  if (!l.reason) bad('reason is needed'); if (!(pol.types || []).some(t => t.n === l.type)) bad('type must be one of: ' + (pol.types || []).map(t => t.n).join(', '));
  if (!l.from || !l.to || l.to < l.from) bad('Check the leave dates.'); if (l.from < today()) bad('Leave cannot start in the past.');
  if (S().L.some(x => x.emp === u.id && x.id !== l.id && clash(x))) bad('You already have a leave request overlapping these dates.');
  if (l.alt === u.id || !active(l.alt)) bad('alternativeId: choose another active person to cover your work.');
  if (S().L.some(x => (x.emp === l.alt || x.alt === l.alt) && x.id !== l.id && clash(x))) bad('That person is not available on these dates. Choose another alternative.');
  let days = 0; for (let d = new Date(l.from + 'T00:00:00Z'), n = 0; d.toISOString().slice(0, 10) <= l.to && n < 400; d.setUTCDate(d.getUTCDate() + 1), n++) if (!off(d.toISOString().slice(0, 10))) days++;
  if (!days) bad('Those dates are all days off.'); if (l.type === 'Casual Leave' && pol.maxConsec && days > pol.maxConsec) bad('Casual leave is limited to ' + pol.maxConsec + ' consecutive days.');
  l.days = days;
}

for (const c of Object.keys(R)) { const r = R[c]; r.post = r.make || c === 'A' ? parse(r.send) : null; r.patch = c === 'A' ? null : parse(r.edits || [r.send, r.also].filter(Boolean).join(' '));
  for (const n of Object.keys({ ...r.post, ...r.patch })) if (!FIELDS[c].full.short(n) && !(n in SPECIAL) && !['read', 'muted', 'favourite', 'join', 'answer'].includes(n)) throw new Error('records.js: ' + c + '.' + n); }

module.exports = { R };
