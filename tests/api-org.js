// Departments, appraisals, salaries, role titles, daily tasks and hybrid work mode: who may see and change what (checked on the server).
const { startServer } = require('./_client');
const PORT = process.argv[2] || 3226, base = 'http://127.0.0.1:' + PORT;
let pass = 0, bad = 0; const ok = (c, m) => { c ? pass++ : bad++; console.log(c ? '  PASS' : '  FAIL', m) };
async function login(u, p) {
  const r = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'wt' }, body: JSON.stringify({ u, p }) });
  const ck = (r.headers.get('set-cookie') || '').split(';')[0], j = await r.json(), H = { 'Content-Type': 'application/json', 'X-Requested-With': 'wt', cookie: ck };
  return { id: j.id, state: async () => (await (await fetch(base + '/api/state', { headers: H })).json()).state,
    sync: async patch => (await fetch(base + '/api/sync', { method: 'POST', headers: H, body: JSON.stringify({ patch }) })).json() };
}
const up = (c, x) => ({ [c]: { up: [x], del: [] } }), del = (c, k) => ({ [c]: { up: [], del: [k] } });
(async () => {
  const srv = await startServer(PORT);
  try {
    const A = await login('admin', 'admin123'), H = await login('hr', 'hr123'), C = await login('ceo', 'ceo123'), L = await login('abishek', 'lead123'), E = await login('abinesh', 'emp123'), O = await login('pooja', 'emp123'), B = await login('bhargavi', 'lead123');
    let s = await A.state();
    console.log('Head of the organization');
    { const E0 = s.E, by = u => E0.find(e => e.u === u), V = await login('sriharsha', 'manager123');
      ok(by('admin').name === 'Admin' && by('admin').role === 'Admin' && !by('admin').mgr, 'Admin is a separate account outside the reporting line');
      ok(by('ceo').mgr === 0, 'the CEO is the head (reports to nobody)');
      ok(by('sriharsha').name === 'Sri Harsha' && by('sriharsha').rt === 'VP' && by('sriharsha').role === 'Manager' && by('sriharsha').mgr === by('ceo').id, 'Sri Harsha is VP and reports to the CEO');
      ok(V.id === by('sriharsha').id, 'Sri Harsha signs in as sriharsha');
      ok(by('babu').mgr === by('sriharsha').id && by('hr').mgr === by('ceo').id, 'Babu reports to Sri Harsha, HR to the CEO');
      ok(!E0.some(e => e.role !== 'Admin' && E0.some(x => x.id === e.mgr && x.role === 'Admin')), 'nobody reports to the Admin account');
      const r0 = await A.sync({ E: { up: [], del: [by('admin').id] } }); ok(r0.msgs.length && r0.state.E.some(e => e.u === 'admin'), "the Admin account can't be removed"); }
    console.log('First sign-in: choose your own password');
    { const raw = async (u, p) => { const r = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'wt' }, body: JSON.stringify({ u, p }) }); return { ok: r.ok, j: await r.json() }; };
      let x = await raw('deepika', 'emp123'); ok(x.ok && x.j.def === true, 'signing in with the default password says a new one must be chosen');
      const D1 = await login('deepika', 'emp123'), me = (await D1.state()).E.find(e => e.id === D1.id);
      let r1 = await D1.sync({ E: { up: [Object.assign({}, me, { _pw: 'emp123', _cur: 'emp123' })], del: [] } }); ok(r1.msgs.some(m => /different/.test(m)), 'the new password must differ from the one given');
      r1 = await D1.sync({ E: { up: [Object.assign({}, me, { _pw: 'Deep2026x', _cur: 'wrong' })], del: [] } }); ok(r1.msgs.some(m => /current password is wrong/.test(m)), 'the current password is checked');
      r1 = await D1.sync({ E: { up: [Object.assign({}, me, { _pw: 'Deep2026x', _cur: 'emp123' })], del: [] } }); ok(!r1.msgs.length, 'the person sets their own password');
      x = await raw('deepika', 'emp123'); ok(!x.ok, 'the given password no longer works');
      x = await raw('deepika', 'Deep2026x'); ok(x.ok && x.j.def === false, 'the new password works and no further change is asked');
      const S0 = await A.state(); await A.sync({ E: { up: [Object.assign({}, S0.E.find(e => e.u === 'deepika'), { _pw: 'Reset123' })], del: [] } });
      x = await raw('deepika', 'Reset123'); ok(x.ok && x.j.def === true, 'after Admin resets it, the person must choose a new password again'); }
    { const st0 = await A.state(), vp = st0.E.find(e => e.u === 'sriharsha'); ok(vp.rt === 'VP' && vp.desig === 'Vice President', 'Sri Harsha is VP – Vice President'); }
    console.log('Departments');
    ok(Array.isArray(s.DPT) && s.DPT.some(d => d.n === 'Development') && s.DPT.some(d => d.n === 'Training'), 'every database starts with a department list (including Training)');
    let r = await H.sync(up('DPT', { id: 'dx', n: 'Research', head: L.id, d: 'R&D' })); ok(!r.msgs.length && r.state.DPT.some(d => d.n === 'Research' && d.head === L.id), 'HR can add a department with a head');
    r = await E.sync(up('DPT', { id: 'dy', n: 'Hackers' })); ok(r.msgs.length && !r.state.DPT.some(d => d.n === 'Hackers'), "an employee can't add departments");
    r = await A.sync(up('DPT', { id: 'dz', n: 'research' })); ok(r.msgs.length, 'no two departments with the same name');
    const dev = s.DPT.find(d => d.n === 'Development'); r = await A.sync(del('DPT', dev.id)); ok(r.msgs.length && r.state.DPT.some(d => d.id === dev.id), "a department with people in it can't be removed");
    r = await A.sync(up('DPT', Object.assign({}, dev, { n: 'Engineering' }))); ok(r.state.DPT.some(d => d.n === 'Engineering') && r.state.E.filter(e => e.dept === 'Engineering').length > 5 && !r.state.E.some(e => e.dept === 'Development'), 'renaming a department moves its people');
    r = await A.sync(del('DPT', 'dx')); ok(!r.state.DPT.some(d => d.n === 'Research'), 'an empty department can be removed');
    console.log('Role titles, reporting and work mode');
    s = await A.state(); const emp = s.E.find(e => e.id === E.id);
    r = await A.sync(up('E', Object.assign({}, emp, { rt: 'Junior Trainer', mode: 'Hybrid' }))); let e2 = r.state.E.find(e => e.id === E.id); ok(e2.rt === 'Junior Trainer' && e2.role === 'Employee', 'Admin sets a role title; access level stays as chosen');
    ok(e2.mode === 'Hybrid', 'Hybrid work mode is saved');
    const newP = { id: 777001, _pw: 'Start123', name: 'Master T', u: 'mastert', role: 'Team Lead', rt: 'Master Trainer', mgr: s.E.find(e => e.u === 'jeyaram').id, dept: 'Training', desig: 'Trainer', email: '', phone: '' };
    r = await H.sync(up('E', newP)); ok(!r.msgs.length && r.state.E.find(e => e.id === 777001).rt === 'Master Trainer', 'HR can add a Master Trainer (Team Lead access)');
    r = await H.sync(up('E', { id: 777002, _pw: 'Start123', name: 'Vice P', u: 'vicep', role: 'Manager', rt: 'VP', mgr: 1 })); ok(r.msgs.length && !r.state.E.some(e => e.id === 777002), "HR can't add a VP (Manager access is Admin-only)");
    r = await A.sync(up('E', { id: 777003, _pw: 'Start123', name: 'Vice P', u: 'vicep', role: 'Manager', rt: 'VP', mgr: s.E.find(e => e.u === 'ceo').id, dept: 'Operations' })); ok(r.state.E.find(e => e.id === 777003).rt === 'VP', 'Admin can add a VP reporting to the CEO');
    r = await A.sync(up('E', { id: 777004, name: 'No Pass', u: 'nopass', role: 'Employee', mgr: s.E.find(e => e.u === 'abishek').id }));
    ok(r.msgs.some(m => /password/i.test(m)) && !r.state.E.some(e => e.id === 777004), 'a new person must be given a password');
    r = await A.sync(up('E', { id: 777005, _pw: 'abc', name: 'Short Pass', u: 'shortp', role: 'Employee', mgr: s.E.find(e => e.u === 'abishek').id }));
    ok(r.msgs.length && !r.state.E.some(e => e.id === 777005), 'the password must be at least 6 characters');
    r = await H.sync(up('E', { id: 777006, _pw: 'Start123', name: 'Custom Title', u: 'customt', role: 'Employee', rt: 'Lab Assistant', mgr: s.E.find(e => e.u === 'abishek').id, dept: 'Robotics Lab' }));
    const ct = r.state.E.find(e => e.id === 777006); ok(ct && ct.rt === 'Lab Assistant' && ct.dept === 'Robotics Lab' && ct.role === 'Employee', 'a typed role title and department are kept (access level stays as chosen)');
    r = await H.sync(up('E', { id: 777007, _pw: 'Start123', name: 'New Intern', u: 'newintern', role: 'Employee', rt: 'Intern', mgr: s.E.find(e => e.u === 'abishek').id, dept: 'Development' }));
    const it = r.state.E.find(e => e.id === 777007); ok(!r.msgs.length && it && it.rt === 'Intern' && it.role === 'Employee', 'HR can add an Intern (Employee access)');
    console.log('Work mode changes are saved (not only notified)');
    { let st = await L.state(), mem = st.E.find(e => e.id === O.id);
      r = await L.sync({ E: { up: [Object.assign({}, mem, { mode: 'Remote' })], del: [] }, N: { up: [{ id: 'nm1', to: O.id, tx: 'Abishek set your work mode to Remote', at: Date.now(), rd: 0, p: 'prof', s: '', ty: 'info' }], del: [] } });
      ok(!r.msgs.length && r.state.E.find(e => e.id === O.id).mode === 'Remote', 'a team lead changes a team member\'s work mode and it is saved');
      r = await L.sync({ E: { up: [Object.assign({}, r.state.E.find(e => e.id === O.id), { name: 'Hacked', role: 'Admin', work: 'Lab work' })], del: [] } }); const o2 = r.state.E.find(e => e.id === O.id);
      ok(o2.name !== 'Hacked' && o2.role === 'Employee' && o2.work === 'Lab work', 'the lead can change only work mode and work focus');
      st = await H.state(); const babu = st.E.find(e => e.u === 'babu');
      r = await H.sync({ E: { up: [Object.assign({}, babu, { mode: 'Hybrid' })], del: [] } }); ok(r.state.E.find(e => e.u === 'babu').mode === 'Hybrid', 'HR can change a manager\'s work mode');
      r = await B.sync({ E: { up: [Object.assign({}, r.state.E.find(e => e.id === O.id), { mode: 'Onsite' })], del: [] } }); ok(r.msgs.length && r.state.E.find(e => e.id === O.id).mode === 'Remote', "a lead can't change the work mode of someone outside their team");
      r = await L.sync({ E: { up: [Object.assign({}, r.state.E.find(e => e.id === O.id), { mode: 'Moon' })], del: [] } }); ok(r.state.E.find(e => e.id === O.id).mode === 'Remote', 'unknown work modes are ignored'); }
    console.log('Staying signed in');
    { const lr = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'wt' }, body: JSON.stringify({ u: 'pooja', p: 'emp123' }) });
      ok(/Max-Age=86400/.test(lr.headers.get('set-cookie') || ''), 'without "Remember me" the sign-in still survives closing the browser (1 day)');
      const lr2 = await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'wt' }, body: JSON.stringify({ u: 'pooja', p: 'emp123', remember: true }) });
      ok(/Max-Age=2592000/.test(lr2.headers.get('set-cookie') || ''), 'with "Remember me" it lasts 30 days'); }
    console.log('Company leave policy');
    { const pol = (await A.state()).pol;
      ok(pol.start === '10:00' && pol.end === '19:00', 'office time is 10:00 – 19:00');
      ok(JSON.stringify(pol.off) === '[0,6]', 'Saturday and Sunday are the weekly off');
      ok(pol.notice === 3 && pol.sickCert === 2, 'planned leave needs 3 days notice; sick leave over 2 days needs a certificate');
      const lid = Date.now(); let lr = await E.sync({ L: { up: [{ id: lid, emp: E.id, type: 'Sick Leave', from: '2099-03-02', to: '2099-03-05', days: 4, chg: 4, unpl: 0, reason: 'fever', st: 'Pending', at: '2099-03-02', by: 0, dat: '', note: '', alt: O.id, aS: 1, dS: 0 }], del: [] } });
      let L0 = lr.state.L.find(x => x.id === lid);
      lr = await C.sync({ L: { up: [Object.assign({}, L0, { dS: 1, st: 'Approved', by: C.id })], del: [] } }); ok(!lr.msgs.length && lr.state.L.find(x => x.id === lid).st === 'Approved', 'the CEO can approve leave (was refused by the server before)');
      L0 = lr.state.L.find(x => x.id === lid);
      lr = await H.sync({ L: { up: [Object.assign({}, L0, { frm: '2099-03-06', crt: '2099-03-06' })], del: [] } }); const L1 = lr.state.L.find(x => x.id === lid);
      ok(L1.frm === '2099-03-06' && L1.crt === '2099-03-06', 'HR records the signed form and the medical certificate');
      lr = await H.sync({ L: { up: [Object.assign({}, L1, { st: 'Rejected' })], del: [] } }); ok(lr.msgs.length && lr.state.L.find(x => x.id === lid).st === 'Approved', 'HR can record paperwork but not approve or reject');
      lr = await E.sync({ L: { up: [Object.assign({}, L1, { frm: '', crt: '' })], del: [] } }); ok((await A.state()).L.find(x => x.id === lid).frm === '2099-03-06', "the employee can't change their own paperwork record");
      const tdy = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date());
      lr = await O.sync({ L: { up: [{ id: lid + 1, emp: O.id, type: 'Casual Leave', from: tdy, to: tdy, days: 1, chg: 1, unpl: 0, reason: 'bank', st: 'Pending', at: tdy, alt: E.id }], del: [] } });
      let x1 = lr.state.L.find(x => x.id === lid + 1); ok(x1 && x1.unpl === 1 && x1.chg >= 3, 'same-day personal leave is unplanned and charged at least 3 days (the browser cannot send fewer)');
      lr = await O.sync({ L: { up: [{ id: lid + 2, emp: O.id, type: 'Casual Leave', from: '2026-11-30', to: '2026-11-30', days: 1, chg: 1, reason: 'personal', st: 'Pending', at: tdy, alt: E.id }], del: [] } });
      x1 = lr.state.L.find(x => x.id === lid + 2); ok(x1 && x1.days === 1 && x1.chg === 3, 'unplanned leave on a Monday counts Saturday, Sunday and Monday (3 days)');
      lr = await O.sync({ L: { up: [{ id: lid + 3, emp: O.id, type: 'Casual Leave', from: '2099-06-12', to: '2099-06-15', days: 9, chg: 1, reason: 'trip', st: 'Pending', at: tdy, alt: E.id }], del: [] } });
      x1 = lr.state.L.find(x => x.id === lid + 3); ok(x1 && x1.days === 2 && x1.chg === 2 && x1.unpl === 0, 'planned leave over a weekend off (2nd Saturday + Sunday) counts only Fri + Mon = 2 days');
      lr = await O.sync({ L: { up: [{ id: lid + 4, emp: O.id, type: 'Sick Leave', from: tdy, to: tdy, reason: 'fever', st: 'Pending', at: tdy, alt: E.id }], del: [] } });
      x1 = lr.state.L.find(x => x.id === lid + 4); ok(x1 && x1.unpl === 0 && x1.chg === x1.days, 'same-day sick leave is not penalised');
      /* CC: like CC in an email */
      const ccId = lid + 5, pv = (await A.state()).E.find(e => e.u === 'pavithra');
      lr = await O.sync({ L: { up: [{ id: ccId, emp: O.id, cc: [B.id, pv.id, O.id, 999999, B.id], type: 'Earned Leave', from: '2099-07-06', to: '2099-07-07', reason: 'family trip', st: 'Pending', at: tdy, alt: E.id }], del: [] } });
      x1 = lr.state.L.find(x => x.id === ccId); ok(x1 && JSON.stringify(x1.cc) === JSON.stringify([B.id, pv.id]), 'CC keeps real people only, once each, never the applicant');
      ok((await B.state()).L.some(x => x.id === ccId), 'a person in CC can see the leave request');
      ok(!(await (await login('madhan', 'emp123')).state()).L.some(x => x.id === ccId), 'someone not in CC (and not the alternative) cannot see it');
      lr = await A.sync({ L: { up: [Object.assign({}, x1, { cc: [A.id], dS: 1 })], del: [] } }); ok(JSON.stringify(lr.state.L.find(x => x.id === ccId).cc) === JSON.stringify([B.id, pv.id]), 'only the applicant sets CC (an approver cannot change it)'); }
    console.log('Holidays 2027');
    { const H = (await E.state()).H, has = (d, n, rr) => H.some(h => h.d === d && h.n === n && +h.r === rr);
      ok(has('2027-01-01', "New Year's Day", 0) && has('2027-10-28', 'Deepavali', 0) && has('2027-01-26', 'Republic Day', 0), 'the 2027 holiday list is in the calendar');
      ok(has('2027-12-25', 'Christmas Day', 0), 'Christmas Day 2027 is a holiday');
      ok(has('2027-03-10', 'Ramzan', 1) && has('2027-10-29', 'Deepavali', 1) && H.filter(h => h.d.startsWith('2027') && +h.r === 1).length === 5, 'the 5 restricted holidays of 2027 are marked restricted');
      ok(H.filter(h => h.d.startsWith('2027')).length === 16, 'no 2027 holiday is added twice'); }
    console.log('Auto check-out at 23:59');
    { const yd = (d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'))(new Date(Date.now() - 864e5));
      await H.sync({ A: { up: [{ d: yd, e: O.id, r: { s: 'P', in: '10:05', late: true } }], del: [] } });
      const a = (await A.state()).A[yd][O.id]; ok(a.out === '23:59' && a.ao === 1, 'a day left checked in is closed automatically at 23:59 (marked as auto check-out)'); }
    console.log('Supporting person on a task');
    { const st0 = await L.state(), mad = st0.E.find(e => e.u === 'madhan');
      let rs = await L.sync({ T: { up: [{ id: 880001, title: 'Robotics lab setup', project: 'Daily tasks', emp: E.id, sup: [O.id, E.id, 999999, mad.id], by: L.id, pri: 'High', due: '2099-01-10', st: 'Pending', pr: 0, hrs: 8, inst: '', fl: [], dl: [], note: '', rr: '', rej: '', ev: {} }], del: [] } });
      let t = rs.state.T.find(x => x.id === 880001); ok(t && JSON.stringify(t.sup) === JSON.stringify([O.id, mad.id]), 'supporting people are kept (team members only, never the assignee, at most 3)');
      rs = await O.sync({ T: { up: [Object.assign({}, t, { st: 'Accepted' })], del: [] } }); ok(rs.msgs.some(m => /can accept or reject/.test(m)), 'a supporting person cannot accept the task for the assignee');
      rs = await E.sync({ T: { up: [Object.assign({}, t, { st: 'Accepted' })], del: [] } }); t = rs.state.T.find(x => x.id === 880001); ok(t.st === 'Accepted', 'the assignee accepts it');
      rs = await O.sync({ T: { up: [Object.assign({}, t, { st: 'In Progress', pr: 40 })], del: [] } }); t = rs.state.T.find(x => x.id === 880001); ok(!rs.msgs.length && t.st === 'In Progress' && t.pr === 40, 'the supporting person can continue the work (start, progress)');
      rs = await O.sync({ T: { up: [Object.assign({}, t, { sup: [O.id, B.id], title: 'Changed' })], del: [] } }); t = rs.state.T.find(x => x.id === 880001); ok(JSON.stringify(t.sup) === JSON.stringify([O.id, mad.id]) && t.title === 'Robotics lab setup', "a supporting person can't change who supports or what was asked");
      rs = await (await login('dhivya', 'emp123')).sync({ T: { up: [Object.assign({}, t, { pr: 90 })], del: [] } }); ok(rs.msgs.length, 'someone not on the task cannot change it'); }
    console.log('Google Meet room for calls');
    { const me = (await O.state()).E.find(e => e.id === O.id);
      let rs = await O.sync({ E: { up: [Object.assign({}, me, { gm: 'https://meet.google.com/abc-defg-hij' })], del: [] } }); ok(rs.state.E.find(e => e.id === O.id).gm === 'https://meet.google.com/abc-defg-hij', 'anyone can save their own Google Meet room');
      rs = await O.sync({ E: { up: [Object.assign({}, rs.state.E.find(e => e.id === O.id), { gm: 'https://evil.example/meet' })], del: [] } }); ok(!rs.state.E.find(e => e.id === O.id).gm, 'a link that is not Google Meet is not saved'); }
    console.log('Any file type can be shared');
    { const EXE = 'data:application/x-msdownload;base64,' + Buffer.from('MZ fake program').toString('base64'), HTM = 'data:text/html;base64,' + Buffer.from('<h1>hi</h1>').toString('base64');
      r = await E.sync({ C: { up: [{ id: 'dm-x', t: 'dm', m: [E.id, O.id], by: E.id, msgs: [{ id: 'mx', by: E.id, tx: 'files', at: Date.now(), fl: [{ id: 'f1', n: 'setup.exe', ty: 'application/x-msdownload', sz: 15, d: EXE }, { id: 'f2', n: 'page.html', ty: 'text/html', sz: 11, d: HTM }] }], rd: {}, lat: Date.now(), at: Date.now() }], del: [] } });
      const fl = ((r.state.C || []).find(c => c.id === 'dm-x') || { msgs: [{ fl: [] }] }).msgs[0].fl;
      ok(fl.length === 2 && fl.every(f => /^\/api\/file\//.test(f.u)), '.exe and .html files are accepted and stored');
      const ck = (await (await fetch(base + '/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'wt' }, body: JSON.stringify({ u: 'pooja', p: 'emp123' }) })).headers.get('set-cookie') || '').split(';')[0];
      const fx = await fetch(base + fl[0].u, { headers: { cookie: ck } }); ok(fx.status === 200 && /attachment/.test(fx.headers.get('content-disposition')) && fx.headers.get('content-type') === 'application/octet-stream', 'the .exe is only ever downloaded, never run in the site'); }
    console.log('Projects and daily tasks');
    r = await L.sync(up('PJ', { n: 'Course build', d: 'x', due: '', dept: 'Training', mem: [] })); ok(r.state.PJ.find(p => p.n === 'Course build').dept === 'Training', 'a project keeps its department');
    r = await L.sync(up('T', { id: 990001, kind: 'd', title: 'Daily stand-up notes', project: 'Daily tasks', emp: E.id, by: L.id, pri: 'Low', due: '2099-01-01', st: 'Pending', pr: 0, hrs: 1, inst: '', fl: [], dl: [], note: '', rr: '', rej: '', ev: {} }));
    const dt = r.state.T.find(t => t.id === 990001); ok(dt && dt.kind === 'd' && dt.project === 'Daily tasks', 'a daily task is saved as a daily task');
    console.log('Appraisals (Admin, HR and CEO only)');
    r = await H.sync(up('APR', { id: 'ap1', emp: E.id, per: '2026 H2', r: 4, g: 'Shipped course', s: 'Fast', i: 'Docs', c: 'Good half', st: 'Draft' })); ok(!r.msgs.length && r.state.APR.some(a => a.id === 'ap1' && a.by === H.id), 'HR can write an appraisal');
    r = await C.sync(up('APR', Object.assign({}, r.state.APR.find(a => a.id === 'ap1'), { r: 5, st: 'Final' }))); ok(r.state.APR.find(a => a.id === 'ap1').st === 'Final' && r.state.APR.find(a => a.id === 'ap1').r === 5, 'the CEO can edit and finalize it');
    ok((await A.state()).APR.some(a => a.id === 'ap1'), 'Admin sees it');
    ok((await E.state()).APR.length === 0, 'the employee does not see appraisals, not even their own');
    ok((await L.state()).APR.length === 0, 'team leads do not see appraisals');
    ok((await login('babu', 'manager123').then(x => x.state())).APR.length === 0, 'managers do not see appraisals');
    r = await L.sync(up('APR', { id: 'ap2', emp: E.id, per: '2026 H1', r: 1, st: 'Final' })); ok(r.msgs.length && !(await A.state()).APR.some(a => a.id === 'ap2'), "a team lead can't write appraisals");
    r = await E.sync(up('APR', { id: 'ap3', emp: E.id, per: '2026 H1', r: 5, st: 'Final' })); ok(r.msgs.length && !(await A.state()).APR.some(a => a.id === 'ap3'), "an employee can't write appraisals");
    r = await H.sync(up('APR', { id: 'ap4', emp: H.id, per: '2026 H1', r: 5 })); ok(r.msgs.length, 'nobody appraises themselves');
    r = await E.sync(del('APR', 'ap1')); ok(r.msgs.length && (await A.state()).APR.some(a => a.id === 'ap1'), "an employee can't delete an appraisal");
    console.log('Salaries');
    r = await H.sync(up('SAL', { id: E.id, basic: 20000, hra: 8000, oth: 2000, gross: 30000, pf: 1800, tax: 0, oded: 200 })); ok(!r.msgs.length && r.state.SAL.find(x => x.id === E.id).gross === 30000, 'HR can set a salary');
    r = await H.sync(up('SAL', { id: O.id, basic: 18000, gross: 18000 }));
    es = await E.state(); ok(es.SAL.length === 1 && es.SAL[0].id === E.id, 'an employee sees only their own salary');
    ok((await L.state()).SAL.every(x => x.id === L.id), "a team lead doesn't see their team's salaries");
    ok((await C.state()).SAL.length >= 2, 'the CEO sees all salaries');
    r = await E.sync(up('SAL', { id: E.id, basic: 999999, gross: 999999 })); ok(r.msgs.length && r.state.SAL[0].gross === 30000, "an employee can't change their salary");
    r = await L.sync(up('SAL', { id: O.id, basic: 1, gross: 1 })); ok(r.msgs.length, "a manager can't change salaries");
    r = await A.sync(up('SAL', { id: E.id, basic: -5, gross: 'abc', pf: 1e15 })); const sx = r.state.SAL.find(x => x.id === E.id); ok(sx.basic === 0 && sx.gross === 0 && sx.pf <= 1e9, 'amounts are cleaned (no negatives, text or huge numbers)');
  } catch (e) { bad++; console.log('ERROR', e) }
  srv.kill(); console.log('\n' + pass + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0);
})();
