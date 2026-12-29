'use strict';
/* Attached files and profile photos, kept apart from the records. */
const path = require('path');
const fs = require('fs');
const { DATA, EXTERNAL } = require('../config');
const { save } = require('./persist');
const { state } = require('./state');
const { dataUrl, sha } = require('../lib/util');

/* ---------- files & profile photos: kept apart from the main data so every update stays small ---------- */
const BLOBS = path.join(DATA, 'blobs');
const bfile = (kind, key) => path.join(BLOBS, kind + '-' + String(key).replace(/[^a-zA-Z0-9_-]/g, ''));
async function blobGet(kind, key) {
  if (EXTERNAL) return state.store.blobGet(kind, String(key));
  try { const f = bfile(kind, key); return { ty: fs.readFileSync(f + '.type', 'utf8'), b: fs.readFileSync(f) }; } catch (e) { return null; }
}
async function blobPut(kind, key, ty, b) {
  if (EXTERNAL) return state.store.blobPut(kind, String(key), ty, b);
  fs.mkdirSync(BLOBS, { recursive: true }); const f = bfile(kind, key); fs.writeFileSync(f, b); fs.writeFileSync(f + '.type', ty);
}
async function blobDel(kind, key) {
  if (EXTERNAL) return state.store.blobDel(kind, String(key));
  const f = bfile(kind, key); try { fs.unlinkSync(f); } catch (e) {} try { fs.unlinkSync(f + '.type'); } catch (e) {}
}
/* attached files arrive inside the data (as data: addresses); move them to the file store and point to /api/file/<key> instead */
async function extFiles() {
  const todo = []; (function walk(o) { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) return o.forEach(walk);
    if (typeof o.d === 'string' && typeof o.n === 'string' && o.d.startsWith('data:')) todo.push(o); else Object.keys(o).forEach(k => walk(o[k])); })(state.DB.state);
  for (const f of todo) { const m = dataUrl(f.d); if (m) { const key = sha(f.d).slice(0, 40); await blobPut('file', key, m[1], Buffer.from(m[2], 'base64')); f.u = '/api/file/' + key; } delete f.d; }
  if (todo.length) save(); return todo.length;
}
/* older data kept photos and files inside db.json */
async function migrate() {
  if (state.DB.photos) { for (const id of Object.keys(state.DB.photos)) { const m = dataUrl(state.DB.photos[id]); if (m) await blobPut('photo', id, m[1], Buffer.from(m[2], 'base64')); } delete state.DB.photos; save(); }
  const n = await extFiles(); if (n && !EXTERNAL) console.log('  Moved ' + n + ' attached file(s) out of db.json into ' + BLOBS);
}

module.exports = { blobGet, blobPut, blobDel, extFiles, migrate };
