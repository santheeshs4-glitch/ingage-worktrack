'use strict';
/* Tasks: assigning, accepting, progress, hold, reassigning, own work with approval. */
const { emp } = require('../data/state');
const { today, okYmd, okId, plain, nowText, ids } = require('../lib/util');

module.exports = function tasks(ctx) {
  const { list, s, isAdmin, u, mine, deny, put, boss, drop } = ctx;
  const { up, del } = list('T', 'id');
  const APPROVER = r => ['Manager', 'Program Manager', 'Team Lead', 'Admin', 'CEO'].includes(r);
  const canSelf = r => !['Admin', 'CEO', 'HR'].includes(r);
  const TST = ['Approval', 'Pending', 'Accepted', 'In Progress', 'On Hold', 'Completed', 'Rejected'];
  const inScope = id => { const e = s.E.find(x => x.id === +id); return !!e && e.status === 'Active' && (isAdmin || u.role === 'CEO' || mine.includes(e.id)); };
  const pushN = (to, tx, ty) => ctx.tell(to, tx, { p: 'my', ty: ty || 'task' });
  const supList = (v, empId) => ids(v).filter(i => i !== +empId && inScope(i)).slice(0, 3);
  up.forEach(inc => {
    let moved = 0;
    if (inc.st != null && !TST.includes(inc.st)) return deny('Unknown task status.');
    const ex = s.T.find(t => t.id == inc.id);
    if (!okYmd(inc.due)) inc.due = ex && okYmd(ex.due) ? ex.due : today();
    if (!['High', 'Medium', 'Low'].includes(inc.pri)) inc.pri = 'Medium';
    ['hrs', 'pr'].forEach(k => { if (k in inc) inc[k] = Math.max(0, +inc[k] || 0); });
    if (inc.ev && typeof inc.ev === 'object') Object.keys(inc.ev).forEach(k => { if (!okId(k)) delete inc.ev[k]; else inc.ev[k] = plain(inc.ev[k]).slice(0, 40); }); else delete inc.ev;
    if (!ex) {
      /* self-assigned work: anyone (except Admin/CEO/HR) may ask an approver to take on a task for themselves */
      delete inc.hist;
      if (inc.self && +inc.emp === u.id) {
        if (!canSelf(u.role)) return deny("Your role can't self-assign work.");
        const ap = emp(inc.ap || inc.by);
        if (!ap || ap.id === u.id || ap.status !== 'Active' || !APPROVER(ap.role)) return deny('Choose a manager to approve your self-assigned work.');
        inc.emp = u.id; inc.self = 1; inc.ap = ap.id; inc.by = ap.id; inc.st = 'Approval';
        return put(s.T, 'id', inc);
      }
      if (!boss) return deny("Only managers can assign tasks.");
      if (!inScope(inc.emp)) return deny('You can only assign tasks to people in your own team.');
      inc.emp = +inc.emp; inc.st = 'Pending'; inc.by = u.id; inc.sup = supList(inc.sup, inc.emp); return put(s.T, 'id', inc);
    }
    const owner = ex.emp === u.id || (Array.isArray(ex.sup) && ex.sup.includes(u.id)), cmd = isAdmin || u.role === 'CEO' || ex.by === u.id || mine.includes(ex.emp);
    if (!owner && !cmd) return deny("You can't change that task.");
    /* a supporting person can carry on the work, but only the assignee accepts or rejects it */
    if (!cmd && ex.emp !== u.id && ex.st === 'Pending' && inc.st !== 'Pending') return deny('Only ' + ((emp(ex.emp) || {}).name || 'the assignee') + ' can accept or reject this task.');
    inc.sup = cmd ? supList(inc.sup, +inc.emp || ex.emp) : (ex.sup || []);
    /* putting work on hold / resuming it */
    if (inc.st === 'On Hold' && ex.st !== 'On Hold' && !['Accepted', 'In Progress'].includes(ex.st)) return deny('Only accepted or in-progress work can be put on hold.');
    if (!cmd) {
      inc.emp = ex.emp; inc.by = ex.by;
      if (ex.st === 'On Hold' && !['On Hold', 'Accepted', 'In Progress'].includes(inc.st)) return deny('Resume this task before changing it.');
      /* the person doing the work cannot rewrite what was asked of them */
      if (!(ex.self && ['Approval', 'Rejected'].includes(ex.st))) ['title', 'project', 'pri', 'due', 'hrs', 'inst'].forEach(k => { inc[k] = ex[k]; });
      if (ex.self) { inc.self = ex.self; inc.ap = ex.ap;
        /* the owner can never approve their own request: Approval is only left by the approver, Rejected can only go back to Approval */
        if (ex.st === 'Approval' && inc.st !== 'Approval') return deny("You can't approve your own request.");
        if (ex.st === 'Rejected' && inc.st !== 'Rejected' && inc.st !== 'Approval') return deny("This work wasn't approved.");
      }
    } else {
      if (inc.by !== ex.by && +inc.by !== u.id) inc.by = ex.by;
      if (+inc.emp !== ex.emp) {
        /* reassigned to someone else: the new person must be in scope, the old person is told */
        if (!inScope(inc.emp)) return deny('You can only assign tasks to people in your own team.');
        inc.emp = +inc.emp; inc.pf = ex.emp; delete inc.self; delete inc.ap; moved = 1;
        /* the trail of who had the task is written here, never trusted from the browser */
        const trail = Array.isArray(ex.hist) && ex.hist.length ? ex.hist.slice() : [{ k: 'assign', at: (ex.ev && ex.ev.as) || nowText(), by: ex.by, to: ex.emp, pr: 0 }];
        trail.push({ k: 'reassign', at: nowText(), by: u.id, from: ex.emp, to: inc.emp, rs: String(inc.rs || '').slice(0, 200), st: ex.st, pr: ex.pr || 0 });
        inc.hist = trail.slice(-50);
        const nm = emp(inc.emp).name, why = inc.rs ? ' Reason: ' + String(inc.rs).slice(0, 200) : '';
        pushN(ex.emp, u.name + ' reassigned your task “' + ex.title + '” to ' + nm + '.' + why, 'warn');
        pushN(inc.emp, u.name + ' reassigned a task to you: ' + inc.title + ' (due ' + inc.due + ')', 'task');
      } else if (u.id !== ex.emp) {
        const ch2 = []; if (inc.due !== ex.due) ch2.push('deadline ' + ex.due + ' → ' + inc.due);
        if (inc.pri !== ex.pri) ch2.push('priority ' + ex.pri + ' → ' + inc.pri);
        if (inc.title !== ex.title) ch2.push('new title “' + inc.title + '”');
        if (inc.project !== ex.project) ch2.push('project ' + ex.project + ' → ' + inc.project);
        if (inc.hrs !== ex.hrs) ch2.push('estimate ' + ex.hrs + ' → ' + inc.hrs + ' hrs');
        if ((inc.inst || '') !== (ex.inst || '')) ch2.push('instructions changed');
        if (ch2.length) pushN(ex.emp, u.name + ' updated your task “' + ex.title + '”: ' + ch2.join(', '), 'warn');
      }
    }
    if (!moved) { if (ex.hist) inc.hist = ex.hist; else delete inc.hist; }
    put(s.T, 'id', inc);
  });
  del.forEach(k => { const ex = s.T.find(t => String(t.id) === String(k));
    if (!ex) return;
    if (isAdmin || u.role === 'CEO' || ex.by === u.id) drop(s.T, 'id', k);
    else if (ex.self && ex.emp === u.id && ['Approval', 'Rejected'].includes(ex.st)) drop(s.T, 'id', k); /* withdraw own request */
    else deny("You can't delete that task."); });
};
