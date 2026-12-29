'use strict';
process.env.TZ = process.env.TZ || 'Asia/Kolkata'; /* office dates and times are Indian time, also on servers that run in UTC (Vercel) */
/* Settings, read from the environment or from the file .env in the main folder (see .env.example). */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), e = process.env, TEST = e.WT_TEST === '1';
/* the automatic tests never read .env and never use the real database */
if (!TEST && !e.VERCEL && fs.existsSync(path.join(ROOT, '.env'))) {
  if (process.loadEnvFile) process.loadEnvFile(path.join(ROOT, '.env')); else console.error('  .env needs Node 20.12 or newer; set the variables another way.');
}
const DATA = e.DATA_DIR || path.join(ROOT, 'data');
/* the database address: DATABASE_URL, or what the Supabase / Vercel Postgres integrations add – a full URL, or else its parts */
function pgAddress() {
  for (const k of ['DATABASE_URL', 'POSTGRES_URL', 'POSTGRES_PRISMA_URL', 'POSTGRES_URL_NON_POOLING']) if (e[k]) return e[k];
  if (e.POSTGRES_PASSWORD && (e.POSTGRES_POOLER_HOST || e.POSTGRES_HOST)) {
    const pool = !!e.POSTGRES_POOLER_HOST, host = pool ? e.POSTGRES_POOLER_HOST : e.POSTGRES_HOST, ref = e.SUPABASE_PROJECT_REF || '';
    let user = e.POSTGRES_USER || 'postgres'; if (pool && ref && !user.includes('.')) user += '.' + ref; /* Supabase's pooler expects postgres.<project ref> */
    return 'postgres://' + encodeURIComponent(user) + ':' + encodeURIComponent(e.POSTGRES_PASSWORD) + '@' + host + ':' + (e.POSTGRES_PORT || (pool ? 6543 : 5432)) + '/' + (e.POSTGRES_DATABASE || 'postgres');
  }
  return '';
}
const PG_URL = (TEST ? e.TEST_DATABASE_URL : pgAddress()) || '';
const KIND = PG_URL ? 'postgres' : 'file'; /* file: only until the database is connected, and for the automatic tests */
module.exports = {
  ROOT, DATA, DB_FILE: path.join(DATA, 'db.json'), FRONTEND: path.join(ROOT, 'frontend'),
  PORT: +e.PORT || 3000, HOST: e.HOST || '0.0.0.0',
  PG_URL, PG_SCHEMA: TEST ? 'wt_test_' + path.basename(DATA).replace(/\W/g, '_').toLowerCase() : '', /* every test has its own tables */
  KIND, EXTERNAL: KIND !== 'file',
  NODB: !!e.VERCEL && KIND === 'file', /* on Vercel files are not kept, so a database is needed */
  LIVE: !e.VERCEL && KIND !== 'postgres', /* an open connection to each browser; with the shared database the pages check every few seconds instead */
  MAX_BODY: 30 * 1024 * 1024, SECURE: e.COOKIE_SECURE === '1' || !!e.VERCEL,
  DEMO: process.argv.includes('--demo') || e.DEMO === '1',
  MEET_URL: (e.MEET_URL || 'https://meet.jit.si/').replace(/\/?$/, '/'), /* base address for the video rooms created for calls and meetings */
  RING_MS: +e.CALL_RING_MS || 60000, /* how long a call rings before it counts as missed */
  SOUNDS: e.SOUNDS_DIR || path.join(ROOT, 'frontend', 'sounds'), /* optional: drop call.mp3 / meeting.mp3 / notification.mp3 / ringback.mp3 here to replace the built-in sounds */
  SOUND_KEYS: { n: 'notification', m: 'meeting', k: 'call', b: 'ringback' }, SOUND_TYPES: { mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', m4a: 'audio/mp4' }
};
