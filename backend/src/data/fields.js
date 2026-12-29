'use strict';
/* The pages use short field names (emp, st, tx …), and the data is stored with them. The /api addresses use the readable names below.
   "short:readable"; a name without ":" is the same in both. sub = small groups of fields inside a record;
   kids = lists inside a record: the name of the list, the field that points to the parent, and the fields of a line. */
const FILE = 'id n:name ty:type sz:size d:data by:uploadedBy at:uploadedAt u:url';
const DEF = {
  E: { path: 'people', coll: 'people', key: 'id', f: 'id name u:username role rt:roleTitle dept:department desig:designation email phone mode:workMode work:workFocus mgr:managerId status joined gm:googleMeet pv:photoVersion' },
  T: { path: 'tasks', coll: 'tasks', key: 'id', date: 'dueDate',
    f: 'id title project kind emp:assignedTo by:assignedBy sup:supportingIds pri:priority due:dueDate st:status pr:progress hrs:estimatedHours inst:instructions note req:fileRequired self:selfAssigned ap:approverId rej:rejectReason rr:reopenReason hw:holdReason hp:statusBeforeHold pf:previousAssignee rs:reassignReason ev:times fl:files dl:completedFiles hist:history',
    sub: { ev: 'as:assignedAt ac:acceptedAt st:startedAt hd:heldAt rz:resumedAt rj:rejectedAt dn:completedAt' },
    kids: { fl: ['task_files', 'taskId', FILE], dl: ['task_completed_files', 'taskId', FILE], hist: ['task_history', 'taskId', 'k:action at by:doneBy from:fromId to:toId pr:progress st:status rs:reason'] } },
  A: { path: 'attendance', coll: 'attendance', key: 'id', date: 'date', f: 'd:date e:employeeId s:status in:checkIn out:checkOut late early:leftEarly ao:autoCheckout od:onDuty pl:place crs:course dn:dayNumber act:activeMinutes idl:idleMinutes cor:corrected man:enteredByHand checkoutReminder:reminderSent' },
  AC: { path: 'attendance-corrections', coll: 'attendance_corrections', key: 'id', date: 'date', f: 'id emp:employeeId d:date in:checkIn out:checkOut why:reason st:status at:requestedAt by:decidedBy dat:decidedOn note od:onDuty pl:place crs:course dn:dayNumber was:before', sub: { was: 's:status in:checkIn out:checkOut' } },
  PJ: { path: 'projects', coll: 'projects', key: 'n', date: 'dueDate', f: 'n:name d:description due:dueDate dept:department by:createdBy mem:memberIds' },
  L: { path: 'leaves', coll: 'leaves', key: 'id', date: 'fromDate', f: 'id emp:employeeId type from:fromDate to:toDate days chg:daysDeducted unpl:unplanned reason st:status at:appliedOn alt:alternativeId aS:alternativeDecision aBy:alternativeDecidedBy aNote:alternativeNote dS:approverDecision dBy:approverId dNote:approverNote by:decidedBy dat:decidedOn note cc:ccIds frm:formReceivedOn crt:certificateReceivedOn' },
  P: { path: 'permissions', coll: 'permissions', key: 'id', date: 'date', f: 'id emp:employeeId date from:fromTime to:toTime mins:minutes reason st:status at:appliedOn by:decidedBy dat:decidedOn note' },
  CO: { path: 'comp-offs', coll: 'compoffs', key: 'id', date: 'workedOn', f: 'id emp:employeeId d:workedOn days why:reason st:status by:decidedBy at:updatedOn note' },
  H: { path: 'holidays', coll: 'holidays', key: 'id', date: 'date', f: 'id d:date n:name t:type r:optional' },
  N: { path: 'notifications', coll: 'notifications', key: 'id', f: 'id to:toId by:fromId tx:text at:createdAt rd:read ty:type p:page s:section k:link' },
  C: { path: 'chats', coll: 'chats', key: 'id', f: 'id t:type n:name m:memberIds by:createdBy at:createdAt lat:lastMessageAt msgs:messages rd:readAt mu:mutedBy fv:favouriteOf pins:pinnedMessageIds locked',
    kids: { msgs: ['chat_messages', 'chatId', 'id by:senderId tx:text at:sentAt fl:files fo:filesOnly q:replyTo rx:reactions sv:savedBy del:deleted sys:system', { fl: FILE, q: 'id by:senderId tx:text at:sentAt' }] } },
  M: { path: 'meetings', coll: 'meetings', key: 'id', date: 'date', f: 'id t:title d:date tm:startTime dur:minutes by:organiserId inv:invitedIds link note st:status j:joinedAt at:createdAt' },
  K: { path: 'calls', coll: 'calls', key: 'id', f: 'id by:callerId to:calledIds vid:video link ch:chatId at:startedAt st:status r:answers ac:answeredAt end:endedAt' },
  DPT: { path: 'departments', coll: 'departments', key: 'id', f: 'id n:name head:headId d:description' },
  APR: { path: 'appraisals', coll: 'appraisals', key: 'id', f: 'id emp:employeeId by:writtenBy per:period r:rating g:goals s:strengths i:improvements c:comments st:status at:createdAt upd:updatedAt' },
  SAL: { path: 'salaries', coll: 'salaries', key: 'id', f: 'id:employeeId gross basic hra oth:otherAllowance pf tax oded:otherDeductions upd:updatedAt by:updatedBy' },
  pol: { path: 'leave-policy', coll: 'settings', key: null, f: 'notice:noticeDays maxConsec:maxCasualDays sickCert:certificateAfterDays start:officeStart end:officeEnd off:weeklyOffDays checkoutReminder types:leaveTypes',
    kids: { types: ['leave_types', 'policyId', 'n:name q:daysPerYear d:details co:fromCompOff'] } }
};
/* two-way renaming that never loses a field: an unknown field whose name is already taken is kept as x_<name> */
function codec(spec, sub = {}) {
  const to = new Map(), from = new Map(), inner = {};
  for (const x of spec.split(' ')) { const [a, b = a] = x.split(':'); if (to.has(a) || from.has(b)) throw new Error('fields.js: ' + x); to.set(a, b); from.set(b, a); }
  for (const k of Object.keys(sub)) inner[k] = typeof sub[k] === 'string' ? codec(sub[k]) : sub[k];
  const deep = (c, v, dir) => Array.isArray(v) ? v.map(x => deep(c, x, dir)) : v && typeof v === 'object' ? c[dir](v) : v;
  return { names: [...from.keys()],
    enc(o) { const r = {}; for (const k of Object.keys(o)) { const n = to.get(k) || (from.has(k) || k.startsWith('x_') ? 'x_' + k : k); r[n] = inner[k] ? deep(inner[k], o[k], 'enc') : o[k]; } return r; },
    dec(o) { const r = {}; for (const n of Object.keys(o)) { const k = from.get(n) || (n.startsWith('x_') ? n.slice(2) : n); r[k] = inner[k] ? deep(inner[k], o[n], 'dec') : o[n]; } return r; },
    short: n => from.get(n) };
}
const FIELDS = {};
for (const [c, d] of Object.entries(DEF)) {
  const kids = Object.entries(d.kids || {}).map(([field, [coll, parent, spec, sub]]) => ({ field, coll, parent, ...codec(spec, sub) }));
  /* row: without the kids; full: with them, as the API shows a record */
  FIELDS[c] = { c, path: d.path, coll: d.coll, key: d.key, date: d.date, kids, row: codec(d.f, d.sub), full: codec(d.f, { ...d.sub, ...Object.fromEntries(kids.map(k => [k.field, k])) }) };
}
module.exports = { FIELDS };
