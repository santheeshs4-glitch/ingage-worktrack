// Task accept flow end to end (real page code + real server, fake DOM): the person who assigned the work
// (and any supporting people) is told when the assignee accepts or rejects it.
const { makeClient, startServer, sleep } = require('./_client');
const PORT = process.argv[2] || 3227;
let pass = 0, bad = 0; const ok = (c, m) => { c ? pass++ : bad++; console.log(c ? '  PASS' : '  FAIL', m) };
(async () => {
  const srv = await startServer(PORT);
  try {
    const lead = makeClient(0), emp = makeClient(0), sup = makeClient(0);
    await lead.login('abishek', 'lead123'); await emp.login('madhan', 'emp123'); await sup.login('abinesh', 'emp123');
    const eid = emp.run('uid'), sid = sup.run('uid'), lid = lead.run('uid');
    const id = lead.run('var t={id:Date.now()+Math.floor(Math.random()*999),title:"Lab report",project:"Daily tasks",emp:' + eid + ',sup:[' + sid + '],by:uid,pri:"High",due:dy(3),st:"Pending",pr:0,hrs:4,inst:"",fl:[],dl:[],note:"",rr:"",rej:"",ev:{as:now()}};D.T.push(t);save();t.id');
    await lead.settle(); await emp.refresh();
    ok(emp.run('tk(' + id + ')&&tk(' + id + ').st') === 'Pending', 'the assignee sees the new task');
    console.log('Accept');
    emp.run('accept(' + id + ')'); await emp.settle(); await lead.refresh(); await sup.refresh();
    ok(lead.run('tk(' + id + ').st') === 'Accepted', 'the task shows as accepted for the person who assigned it');
    const n = lead.run('D.N.filter(function(n){return /accepted/i.test(n.tx)&&/Lab report/.test(n.tx)})');
    ok(n.length === 1, 'the person who assigned it gets an "accepted" notification');
    ok(n[0] && n[0].p && n[0].s === 'ap:' + id, 'clicking the notification opens that task');
    ok(sup.run('D.N').some(x => /accepted/i.test(x.tx) && /Lab report/.test(x.tx)), 'supporting people are told too');
    ok(lead.run('D.N.filter(function(n){return !n.rd}).length') >= 1, 'it counts as unread');
    console.log('Reject');
    const id2 = lead.run('var t={id:Date.now()+Math.floor(Math.random()*999),title:"Second job",project:"Daily tasks",emp:' + eid + ',by:uid,pri:"Low",due:dy(3),st:"Pending",pr:0,hrs:1,inst:"",fl:[],dl:[],note:"",rr:"",rej:"",ev:{as:now()}};D.T.push(t);save();t.id');
    await lead.settle(); await emp.refresh();
    emp.run('ask=function(a,b,cb){cb("Busy with exams")};rejectT(' + id2 + ')'); await emp.settle(); await lead.refresh();
    ok(lead.run('D.N').some(x => /reject/i.test(x.tx) && /Second job/.test(x.tx)), 'a rejection is notified too');
  } catch (e) { bad++; console.log('ERROR', e && e.stack || e) } finally { srv.kill(); console.log(pass + ' passed, ' + bad + ' failed'); process.exit(bad ? 1 : 0) }
})();
