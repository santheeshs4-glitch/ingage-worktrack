'use strict';
/* A separate address for every kind of record:   GET /api/tasks   GET /api/tasks/:id   POST /api/tasks   PATCH /api/tasks/:id   DELETE /api/tasks/:id
   What a person may see comes from rules/view, what they may save from rules/ – the same as for the pages. See API.md. */
const { clone } = require('../lib/util'), { S, emp } = require('../data/state'), { FIELDS: F } = require('../data/fields'), { sidOf } = require('../services/sessions');
const { view } = require('../rules/view'), { saveChanges, tidyFiles } = require('../rules/save'), { send, body } = require('../http/respond'), { signedIn } = require('../http/handlers');
const { Bad, bad, CHECK, HINT, files, input } = require('../records/input'), { txtId } = require('../records/ids'), { R } = require('../records/definitions'), { PUBLIC, attId, rows, show, pick } = require('../records/query');

function save(req, u, patch, tells = []) {
  const no = saveChanges(u, patch, sidOf(req)); if (no.length) bad(no.join(' '), /can't|only |not in that|needs approval|password first/i.test(no.join(' ')) ? 403 : 400);
  const up = tells.filter(([to]) => to && to !== u.id).map(([to, tx, p, s, ty]) => ({ id: txtId(), to, tx, p, s, ty, k: '' })); if (up.length) saveChanges(u, { N: { up } });
}

module.exports = r => {
  const route = (m, p, h, code = 200) => r[m](p, signedIn(async (req, res, u) => {
    try { const o = await h(req, u); if (m !== 'get') await tidyFiles(); send(res, code, o); } catch (e) { if (e instanceof Bad) return send(res, e.code, { error: e.msg }); throw e; } }, true));
  const find = (c, u, id) => { const x = (view(u)[c] || []).find(y => String(y[F[c].key]) === String(id)); return x || bad('Not found.', 404); };

  route('get', '/', () => ({ help: 'See API.md. Every address shows only what the signed-in person may see.', addresses: Object.keys(R).map(c => ({ path: '/api/' + F[c].path, view: PUBLIC(c), add: R[c].post ? R[c].send : null, change: R[c].patch ? Object.entries(R[c].patch).map(([k, x]) => k + ':' + x.t).join(' ') : null, delete: !!R[c].del })) }));

  for (const c of Object.keys(R)) {
    const p = '/' + F[c].path, d = R[c], names = c === 'C' ? PUBLIC(c).filter(n => n !== 'messages').concat('messageCount') : PUBLIC(c);
    if (c === 'pol') {
      route('get', p, (q, u) => show('pol', view(u).pol));
      route('patch', p, async (q, u) => { save(q, u, { pol: d.edit(u, clone(S().pol), input(c, await body(q), d.patch)) }); return show('pol', S().pol); }); continue;
    }
    route('get', p, (q, u) => pick(rows(c, view(u)), q.query, names, F[c].date));
    if (c === 'A') {
      route('get', p + '/:id', (q, u) => rows('A', view(u)).find(x => x.id === q.params.id) || bad('Not found.', 404));
      /* one address for a new day and for a change: the record of that person on that day */
      route('post', p, async (q, u) => { const { d: day, e, ...v } = input(c, await body(q), d.post, true), old = (S().A[day] || {})[e], r0 = { s: 'P', ...clone(old || {}), ...v };
        if (!emp(e)) bad('employeeId: that person was not found.'); if (r0.s !== 'P') { delete r0.in; delete r0.out; delete r0.late; delete r0.early; }
        else { const pol = S().pol || {}; r0.late = !r0.od && !!r0.in && r0.in > (pol.start || '10:00'); if (r0.out) { if (r0.in && r0.out < r0.in) bad('checkOut must be after checkIn'); r0.early = !r0.od && r0.out < (pol.end || '19:00'); } }
        save(q, u, { A: { up: [{ d: day, e, r: r0, previousOut: old && old.out }] } }); const now = (S().A[day] || {})[e]; if (!now) bad('This could not be saved.', 403); return { id: attId(day, e), ...F.A.row.enc({ d: day, e, ...now }) }; });
      continue;
    }
    route('get', p + '/:id', (q, u) => show(c, find(c, u, q.params.id)));
    route('post', p, async (q, u) => { const tells = [], x = d.make(u, input(c, await body(q), d.post, true), (...t) => tells.push(t)), id = String(x[F[c].key]);
      save(q, u, { [c]: { up: [x] } }, tells); const y = (S()[c] || []).find(z => String(z[F[c].key]) === id); if (!y) bad('This could not be saved.', 403);
      return show(c, (view(u)[c] || []).includes(y) || c !== 'E' ? y : view(u).E.find(z => z.id === y.id)); }, 201);
    route('patch', p + '/:id', async (q, u) => { const old = clone(find(c, u, q.params.id)), v = input(c, await body(q), d.patch), before = JSON.stringify(old), tells = [], sent = { ...v };
      const x = d.edit ? d.edit(u, clone(old), v, (...t) => tells.push(t)) : Object.assign(clone(old), v), id = String(x[F[c].key]), asked = JSON.stringify(x) !== before, want = clone(x); /* the rules may put values back in x */
      save(q, u, { [c]: { up: [x] } }, tells); const y = (view(u)[c] || []).find(z => String(z[F[c].key]) === id); if (!y) return { ok: true };
      /* fields this person may not change stay as they were: say so instead of looking saved */
      const kept = Object.keys(sent).filter(k => k[0] !== '_' && k in want && k !== 'fl' && k !== 'dl' && JSON.stringify(want[k]) !== JSON.stringify(y[k]) && JSON.stringify(old[k]) === JSON.stringify(y[k])).map(k => F[c].full.enc({ [k]: 0 })).map(o => Object.keys(o)[0]);
      if (asked && kept.length && kept.length === Object.keys(sent).length) bad('You can\'t change: ' + kept.join(', '), 403); return kept.length ? { ...show(c, y), notChanged: kept } : show(c, y); });
    if (d.del) route('delete', p + '/:id', (q, u) => { const x = find(c, u, q.params.id), k = x[F[c].key]; save(q, u, { [c]: { del: [k] } }); if ((S()[c] || []).some(y => String(y[F[c].key]) === String(k))) bad("You can't delete this.", 403); return { ok: true }; });
  }

  /* chat messages */
  const kid = F.C.kids[0], msg = m => kid.enc(m), put = (q, u, c, m, tells) => { save(q, u, { C: { up: [{ ...clone(c), msgs: [m], lat: Math.max(c.lat || 0, m.at || 0) }] } }, tells); return S().C.find(x => x.id === c.id).msgs.find(x => x.id === m.id) || bad('This could not be saved.', 403); };
  route('get', '/chats/:id/messages', (q, u) => pick((find('C', u, q.params.id).msgs || []).map(msg), q.query, kid.names));
  route('post', '/chats/:id/messages', async (q, u) => { const c = find('C', u, q.params.id), b = await body(q) || {}, x = Object.keys(b).find(k => !['text', 'files'].includes(k)); if (x) bad('"' + x + '" can\'t be set here. Fields: text, files');
    const tx = 'text' in b ? CHECK.s(b.text) : '', fl = 'files' in b ? CHECK.f(b.files) : []; if (tx === undefined) bad('"text" ' + HINT.s); if (!fl) bad('"files" ' + HINT.f); if (!tx && !fl.length) bad('Needed: text or files');
    const last = (c.msgs || [])[c.msgs.length - 1], m = { id: txtId(), by: u.id, tx: tx.slice(0, 2000) || '📎 ' + fl.length + ' file(s)', at: Math.max(Date.now(), last ? last.at + 1 : 0) }; if (fl.length) { m.fl = files(fl, [], u); if (!tx) m.fo = 1; }
    return msg(put(q, u, c, m, c.m.filter(i => !(c.mu || {})[i]).map(i => [i, u.name + (c.t === 'group' ? ' in “' + c.n + '”' : '') + ': ' + m.tx.slice(0, 70), 'chat', c.id, 'chat']))); }, 201);
  route('delete', '/chats/:id/messages/:mid', (q, u) => { const c = find('C', u, q.params.id), m = (c.msgs || []).find(x => x.id === q.params.mid) || bad('Not found.', 404); if (m.by !== u.id) bad('Only the writer can delete a message.', 403); return msg(put(q, u, c, { ...clone(m), del: 1 })); });
};
