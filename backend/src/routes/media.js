'use strict';
/* Profile photos, attached files and alert sounds. */
const { HR_ROLES, PHOTO_MAX } = require('../lib/constants'), { dataUrl } = require('../lib/util'), { state, emp } = require('../data/state'), { save } = require('../data/persist');
const { blobGet, blobPut, blobDel } = require('../data/files'), { view } = require('../rules/view'), { mustPw } = require('../services/sessions'), { soundFiles } = require('../services/sounds');
const { SEC, send, body } = require('../http/respond'), { signedIn } = require('../http/handlers');

module.exports = r => {
  r.get('/sounds', signedIn((req, res) => send(res, 200, soundFiles())));

  r.get('/photo/:id', signedIn(async (req, res) => { /* the ?v= version in the address changes whenever the photo does, so it can be cached */
    const ph = /^\d+$/.test(req.params.id) ? await blobGet('photo', req.params.id) : null; if (!ph || !/^image\/(jpeg|png|webp)$/.test(ph.ty)) return send(res, 404, { error: 'No photo.' });
    res.writeHead(200, Object.assign({ 'Content-Type': ph.ty, 'Content-Length': ph.b.length, 'Cache-Control': 'private, max-age=31536000, immutable' }, SEC)); res.end(ph.b); }));
  r.post('/photo', signedIn(async (req, res, u) => { /* set or remove a profile photo: your own, or (Admin / HR) someone you manage */
    if (mustPw(u)) return send(res, 403, { error: 'Choose your own password first.' });
    const b = (await body(req)) || {}, id = +b.id || u.id, e = emp(id); if (!e) return send(res, 404, { error: 'Person not found.' });
    if (id !== u.id && u.role !== 'Admin' && !(u.role === 'HR' && HR_ROLES.includes(e.role))) return send(res, 403, { error: "You can't change this person's photo." });
    if (b.data == null || b.data === '') { await blobDel('photo', id); delete e.pv; }
    else {
      const d = String(b.data); if (!/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(d)) return send(res, 400, { error: 'Please choose a JPG, PNG or WebP picture.' });
      if (d.length > PHOTO_MAX * 4 / 3 + 40) return send(res, 413, { error: 'That photo is too large.' });
      const m = dataUrl(d); await blobPut('photo', id, m[1], Buffer.from(m[2], 'base64')); e.pv = Date.now();
    }
    state.DB.v++; save(true); return send(res, 200, { ok: true, pv: e.pv || 0, state: view(u), v: state.DB.v });
  }));
  r.get('/file/:key', signedIn(async (req, res) => { /* attached file; the address is a fingerprint of the content, so it never changes and cannot be guessed */
    if (!/^[a-f0-9]{40}$/.test(req.params.key)) return send(res, 404, { error: 'File not found.' });
    const f = await blobGet('file', req.params.key); if (!f) return send(res, 404, { error: 'File not found.' });
    const safe = /^(image\/(png|jpeg|gif|webp)|application\/pdf|video\/[\w.+-]+|audio\/[\w.+-]+|text\/plain)$/.test(f.ty);
    res.writeHead(200, Object.assign({}, SEC, { 'X-Frame-Options': 'SAMEORIGIN', 'Content-Type': safe ? f.ty : 'application/octet-stream', 'Content-Length': f.b.length, 'Cache-Control': 'private, max-age=31536000, immutable', 'Content-Disposition': safe ? 'inline' : 'attachment' },
      f.ty === 'application/pdf' ? {} : { 'Content-Security-Policy': "default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox" }));
    return res.end(f.b);
  }));
};
