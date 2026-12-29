'use strict';
/* The one way to save for a signed-in person. Until they have chosen their own password, that is all they can save. */
const { state } = require('../data/state'), { mustPw } = require('../services/sessions'), { applyPatch } = require('./index');
const { extFiles, blobDel } = require('../data/files');

function saveChanges(u, patch, sid) {
  if (!mustPw(u)) return applyPatch(u, patch, sid);
  const me = ((patch.E && Array.isArray(patch.E.up) && patch.E.up) || []).find(x => x && +x.id === u.id && x._pw);
  if (me) return applyPatch(u, { E: { up: [{ ...u, _pw: me._pw, _cur: me._cur }], del: [] } }, sid);
  return Object.keys(patch).some(k => k !== 'N') ? ['Choose your own password first.'] : [];
}
/* after saving: move new files out of the records, delete the photos of removed people */
async function tidyFiles() { await extFiles(); for (const k of state.gone.splice(0)) await blobDel('photo', k); }

module.exports = { saveChanges, tidyFiles };
