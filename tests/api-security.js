// Permission rules, forced password choice and attendance correction requests, against a real server with its own temporary data.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const PORT = process.argv[2] || 3228, base = 'http://127.0.0.1:' + PORT;
let pass = 0, fail = 0; const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  PASS ' : '  FAIL ') + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms)), H = { 'Content-Type': 'application/json', 'X-Requested-With': 'wt' };
async function start(env) {
  const srv = spawn('node', [path.join(__dirname, '..', 'backend', 'server.js')], { env: Object.assign({}, process.env, { WT_TEST: '1', PORT, DATA_DIR: fs.mkdtempSync(path.join(os.tmpdir(), 'wtsec-')) }, env), stdio: 'pipe' });
  for (let i = 0; i < 100; i++) { try { if ((await fetch(base + '/api/health')).ok) break; } catch (e) {} await sleep(100); } return srv;
}
async function login(u, p) {
  const r = await fetch(base + '/api/login', { method: 'POST', headers: H, body: JSON.stringify({ u, p }) }), c = (r.headers.get('set-cookie') || '').split(';')[0], j = await r.json();
  return { ...j, ok: r.ok, sync: async patch => { const x = await fetch(base + '/api/sync', { method: 'POST', headers: { ...H, cookie: c }, body: JSON.stringify({ patch }) }); return { code: x.status, ...(await x.json()) }; } };
}
const up = (k, ...o) => ({ [k]: { up: o, del: [] } }), del = (k, id) => ({ [k]: { up: [], del: [id] } });
const day = n => new Date(Date.now() + 330 * 6e4 + n * 864e5).toISOString().slice(0, 10), clock = () => new Date(Date.now() + 330 * 6e4).toISOString().slice(11, 16);
const stop = async s => { const d = new Promise(r => s.on('exit', r)); s.kill(); await d; };
(async () => {
  let srv = await start({});
  try {
    const a = await login('abinesh', 'emp123'), m = await login('madhan', 'emp123'), lead = await login('abishek', 'lead123'), other = await login('bhargavi', 'lead123'), boss = await login('babu', 'manager123'), adm = await login('admin', 'admin123'), hr = await login('hr', 'hr123'), ceo = await login('ceo', 'ceo123');
    let r, l; const getL = (r, id) => r.state.L.find(x => x.id === id), Y = +day(0).slice(0, 4) + 2;
    console.log('Leave');
    const L = { id: 1, emp: a.id, alt: m.id, type: 'Casual Leave', from: Y + '-03-01', to: Y + '-03-02', reason: 'trip', st: 'Pending' };
    r = await a.sync(up('L', L)); l = getL(r, 1); ok(l && l.st === 'Pending', 'leave can be applied for');
    r = await m.sync(up('L', { ...l, st: 'Approved' })); ok(getL(r, 1).st === 'Pending' && r.msgs.length, 'the covering colleague cannot approve the leave');
    r = await m.sync(up('L', { ...l, aS: 1, dS: 1, st: 'Approved', to: Y + '-03-20' })); l = getL(r, 1); ok(l.aS === 1 && !l.dS && l.st === 'Pending' && l.to === Y + '-03-02', 'accepting cover records only the cover');
    r = await a.sync(up('L', { ...l, to: Y + '-03-05' })); ok(getL(r, 1).to === Y + '-03-02' && r.msgs.length, 'dates cannot change once someone has answered');
    r = await boss.sync(up('L', { ...l, dS: 1, st: 'Approved' })); ok(getL(r, 1).st === 'Approved', 'a manager approves it');
    r = await a.sync(del('L', 1)); ok(getL(r, 1), 'approved leave cannot be deleted by the applicant');
    r = await a.sync(up('L', { ...L, id: 2, to: Y + '-05-30', from: Y + '-04-01' })); ok(!getL(r, 2) && /left/.test(r.msgs[0]), 'leave over the yearly limit is refused');
    r = await a.sync(up('L', { ...L, id: 3, type: 'Loss of Pay', from: Y + '-04-01', to: Y + '-05-30' })); ok(getL(r, 3), 'Loss of Pay has no limit');
    await a.sync(up('L', { ...L, id: 4, from: Y + '-06-01', to: Y + '-06-02' })); r = await m.sync(up('L', { ...L, id: 4, aS: -1, st: 'Rejected' })); ok(getL(r, 4).st === 'Rejected', 'the covering colleague can refuse');
    await a.sync(up('L', { ...L, id: 5, from: Y + '-07-01', to: Y + '-07-02' })); r = await boss.sync(up('L', { ...getL(await boss.sync({}), 5), dS: 1 })); r = await m.sync(up('L', { ...getL(await m.sync({}), 5), aS: 1 })); ok(getL(r, 5).st === 'Approved', 'approver first, then cover accepted = approved');

    console.log('Own attendance');
    const A = (r, d, p) => (r.state.A[d] || {})[p.id], T = day(0), Yd = day(-1);
    r = await a.sync({ A: { up: [{ d: Yd, e: a.id, r: { s: 'P', in: '09:00', out: '19:00' } }] } }); ok(!A(r, Yd, a) && r.msgs.length, 'a past day cannot be written directly');
    r = await a.sync({ A: { up: [{ d: day(3), e: a.id, r: { s: 'P', in: '09:00' } }] } }); ok(!A(r, day(3), a), 'a future day cannot be marked present');
    r = await a.sync({ A: { up: [{ d: day(3), e: a.id, r: { s: 'PL', od: 1, pl: 'PSG', crs: 'Robotics', dn: 2 } }] } }); ok(A(r, day(3), a).s === 'PL', 'an on-duty day can be planned');
    const c0 = clock(); r = await a.sync({ A: { up: [{ d: T, e: a.id, r: { s: 'P', in: '00:00', late: false } }] } }); const c1 = clock();
    if (c0 > '00:06') ok([c0, c1].includes(A(r, T, a).in), 'check-in uses the real time, not the time sent'); ok(A(r, T, a).late === (A(r, T, a).in > '10:00'), 'late is worked out by the server');
    const tin = A(r, T, a).in; r = await a.sync({ A: { up: [{ d: T, e: a.id, r: { s: 'P', in: '00:01', late: false } }] } }); ok(A(r, T, a).in === tin, 'the check-in time cannot be changed later');
    r = await a.sync({ A: { up: [{ d: T, e: a.id, r: { s: 'P', in: tin, out: clock() } }] } }); ok(A(r, T, a).out, 'check-out works');
    r = await boss.sync({ A: { up: [{ d: Yd, e: boss.id, r: { s: 'P', in: '09:00', out: '19:00' } }] } }); ok(!A(r, Yd, boss), 'a manager cannot write their own past day either');
    r = await lead.sync({ A: { up: [{ d: day(-3), e: m.id, r: { s: 'P', in: '10:00', out: '19:00' } }] } }); ok(A(r, day(-3), m).in === '10:00', 'a team lead can still correct their team');
    r = await other.sync({ A: { up: [{ d: day(-4), e: m.id, r: { s: 'A' } }] } }); ok(r.msgs.length, "another team's lead cannot");

    console.log('Correction requests');
    const Q = { id: 11, emp: a.id, d: Yd, in: '10:30', out: '18:00', why: 'forgot', st: 'Approved', by: a.id }, q = (r, id) => r.state.AC.find(x => x.id === id);
    r = await a.sync(up('AC', Q)); ok(q(r, 11).st === 'Pending' && !A(r, Yd, a), 'a request always starts as waiting and changes nothing yet');
    r = await a.sync(up('AC', { ...q(r, 11), st: 'Approved' })); ok(q(r, 11).st === 'Pending', 'nobody approves their own');
    r = await a.sync(up('AC', { ...Q, id: 12 })); ok(!q(r, 12), 'only one waiting request per day');
    r = await m.sync({}); ok(!q(r, 11), 'colleagues cannot see it'); r = await other.sync(up('AC', { ...Q, st: 'Approved' })); ok(r.msgs.length, "another team's lead cannot approve it");
    r = await lead.sync({}); ok(q(r, 11) && r.state.N.some(n => /abinesh asked to correct/i.test(n.tx) && n.p === 'att'), 'the team lead sees it and is notified');
    r = await lead.sync(up('AC', { ...q(r, 11), st: 'Approved', in: '08:00' })); ok(A(r, Yd, a).in === '10:30' && A(r, Yd, a).out === '18:00' && A(r, Yd, a).late && A(r, Yd, a).early && A(r, Yd, a).cor, 'approval writes the requested times');
    r = await lead.sync(up('AC', { ...q(r, 11), st: 'Rejected' })); ok(q(r, 11).st === 'Approved', 'a decided request is final');
    r = await a.sync({}); ok(r.state.N.some(n => /approved your attendance correction/.test(n.tx)), 'the employee is told');
    r = await a.sync(up('AC', { ...Q, id: 13, d: day(-2), od: 1, pl: 'PSG', crs: 'Robotics', dn: 3 })); r = await hr.sync(up('AC', { ...Q, id: 13, st: 'Approved' })); ok(A(r, day(-2), a).od === 1 && A(r, day(-2), a).pl === 'PSG' && !A(r, day(-2), a).late, 'a missed on-duty day is approved by HR');
    r = await a.sync(up('AC', { ...Q, id: 14, d: day(-5) })); r = await lead.sync(up('AC', { ...Q, id: 14, st: 'Rejected', note: 'not in office' })); ok(!A(r, day(-5), a) && q(r, 14).note === 'not in office', 'rejecting changes nothing and keeps the reason');
    for (const [x, why] of [[{ d: day(1) }, 'a future date'], [{ d: day(-90) }, 'a date too long ago'], [{ out: '09:00' }, 'check-out before check-in'], [{ why: '' }, 'no reason'], [{ out: '' }, 'a past day without check-out'], [{ emp: m.id }, 'someone else']]) { r = await a.sync(up('AC', { ...Q, id: 20, d: day(-6), ...x })); ok(!q(r, 20), 'refused: ' + why); }
    r = await a.sync(up('AC', { ...Q, id: 21, d: day(-7) })); r = await a.sync(del('AC', 21)); ok(!q(r, 21), 'a waiting request can be cancelled');
    r = await a.sync(del('AC', 11)); ok(q(r, 11), 'a decided request cannot be removed');
    r = await ceo.sync({}); ok(q(r, 11), 'the CEO can see requests');

    console.log('Chat');
    const C = r => r.state.C.find(c => c.id === 'g1'), msg = (id, by, tx) => ({ id, by, tx, at: Date.now() });
    r = await a.sync(up('C', { id: 'g1', t: 'group', n: 'Team', m: [a.id, m.id, lead.id], by: a.id, msgs: [msg('m1', a.id, 'original')], rd: {}, lat: 1 }));
    r = await m.sync(up('C', { ...C(r), n: 'Hacked', by: m.id, m: [m.id, other.id], msgs: [{ ...msg('m1', a.id, 'changed'), del: 1, rx: { '👍': [m.id, lead.id] }, sv: { [m.id]: 1, [a.id]: 1 } }, msg('m2', a.id, 'fake'), msg('m3', m.id, 'mine')] }));
    const g = C(r), m1 = g.msgs.find(x => x.id === 'm1'); ok(m1.tx === 'original' && !m1.del, "nobody can change or delete another person's message");
    ok(JSON.stringify(m1.rx) === JSON.stringify({ '👍': [m.id] }) && m1.sv[m.id] && !m1.sv[a.id], 'reactions and saves count only for yourself');
    ok(!g.msgs.some(x => x.id === 'm2') && g.msgs.some(x => x.id === 'm3'), 'nobody can write as someone else'); ok(g.n === 'Team' && g.by === a.id && g.m.length === 3, 'only the creator changes the group');
    r = await m.sync(up('C', { ...g, msgs: [{ ...m1, rx: { '<img src=x>': [m.id] } }] })); ok(!Object.keys(C(r).msgs[0].rx || {}).length, 'a reaction can be removed, and code is not accepted as one');
    r = await m.sync(del('C', 'g1')); ok(C(r), 'a member cannot delete the group');
    r = await a.sync(up('C', { ...g, msgs: [{ ...m1, del: 1, tx: '' }] })); ok(C(r).msgs[0].del && C(r).msgs.length === 2, 'you can delete your own message');
    r = await m.sync(up('C', { ...g, m: [a.id, lead.id] })); r = await a.sync({}); ok(!C(r).m.includes(m.id) && C(r).m.length === 2, 'a member can leave');
    r = await a.sync(up('C', { ...C(r), n: 'Team 2', m: [a.id, lead.id, m.id] })); ok(C(r).n === 'Team 2' && C(r).m.length === 3, 'the creator can rename and add people');
    r = await a.sync(del('C', 'g1')); ok(!C(r), 'the creator can delete it');

    console.log('Notifications and task values');
    await a.sync(up('N', { id: 'n1', to: m.id, by: ceo.id, tx: 'Leave approved by the CEO', at: 9e15, p: "x');alert(1)//" })); r = await m.sync({}); const n = r.state.N.find(x => x.id === 'n1'); ok(n.by === a.id && n.at < Date.now() + 1000 && n.p === '', 'a notification always carries its real sender and time');
    r = await a.sync(up('T', { id: 501, title: 'x', project: 'p', emp: a.id, self: 1, ap: lead.id, st: 'Approval', due: '<img src=x onerror=alert(1)>', pri: '"><script>', hrs: '<b>', pr: '<b>', ev: { as: '<img>' } })); const t = r.state.T.find(x => x.id === 501); ok(t && !/[<>]/.test(JSON.stringify(t)), 'code in task dates, priority or hours is removed');
    r = await a.sync(up('T', { ...t, id: '1);alert(1' })); ok(!r.state.T.some(x => x.id === '1);alert(1'), 'code in an id is refused');

    console.log('Passwords');
    const m2 = await login('madhan', 'emp123'); r = await m.sync(up('E', { id: m.id, _pw: 'emp123x', _cur: 'emp123' })); ok(!r.msgs.length, 'password changed');
    ok((await m2.sync({})).code === 401, 'other devices are signed out'); ok((await m.sync({})).code === 200, 'this device stays signed in');
    await adm.sync(up('E', { ...r.state.E.find(e => e.id === m.id), _pw: 'Temp2027' })); ok((await m.sync({})).code === 401, 'a reset by Admin signs the person out');
  } finally { await stop(srv); }

  console.log('Skip for now'); srv = await start({ WT_MUST_CHANGE_PW: '' });
  try {
    const all = [['admin', 'admin123'], ['ceo', 'ceo123'], ['hr', 'hr123'], ['babu', 'manager123'], ['abishek', 'lead123'], ['pooja', 'emp123']], g = []; for (const x of all) g.push(await login(...x));
    ok(g.every(x => x.def === true && x.must === false), 'every role is asked for an own password and may skip');
    const p = g[5], r = await p.sync({ A: { up: [{ d: day(0), e: p.id, r: { s: 'P', in: clock() } }] } }); ok(!r.msgs.length && r.state.A[day(0)][p.id].in, 'after skipping the site can be used');
    ok((await login('pooja', 'emp123')).def === true, 'and it is asked again at the next sign-in');
  } finally { await stop(srv); }

  console.log('Strict rule: a well-known password must be changed first'); srv = await start({ WT_MUST_CHANGE_PW: '1' });
  try {
    const p = await login('pooja', 'emp123'); ok(p.must === true, 'sign-in says a new password is required');
    let r = await p.sync({ A: { up: [{ d: day(0), e: p.id, r: { s: 'P', in: clock() } }] } }); ok(r.msgs.length && !(r.state.A[day(0)] || {})[p.id], 'nothing can be saved before that');
    r = await p.sync(up('E', { id: p.id, _pw: 'lead123', _cur: 'emp123' })); ok(/easy/.test(r.msgs[0]), 'another well-known default is refused');
    r = await p.sync(up('E', { id: p.id, _pw: 'Blue-kite-7', _cur: 'emp123' })); ok(!r.msgs.length, 'own password accepted');
    r = await p.sync({ A: { up: [{ d: day(0), e: p.id, r: { s: 'P', in: clock() } }] } }); ok(r.state.A[day(0)][p.id].in, 'then everything works');
    ok((await login('pooja', 'Blue-kite-7')).must === false, 'and it is not asked again');
    const adm = await login('admin', 'admin123'); ok(adm.must === true, 'Admin must change the default password too'); await adm.sync(up('E', { id: adm.id, _pw: 'Green-lamp-4', _cur: 'admin123' }));
    const boss = await login('admin', 'Green-lamp-4'), give = async pw => { const s = await boss.sync({}), e = s.state.E.find(x => x.id === p.id); await boss.sync(up('E', { ...e, _pw: pw })); return login('pooja', pw); };
    let g = await give('Work-7h3kq'); ok(g.def === true && g.must === false, 'with a given password that is not public, Skip for now is offered');
    r = await g.sync({ N: { up: [], del: [] } }); ok(r.code === 200 && !r.msgs.length, 'and the site can be used');
    g = await give('emp123'); ok(g.must === true, 'a well-known password given again must be changed');
  } finally { await stop(srv); }
  console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
