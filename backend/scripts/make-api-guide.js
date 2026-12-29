'use strict';
/* Writes API.md:  npm run api-guide */
process.env.WT_TEST = '1'; process.env.DATA_DIR = require('fs').mkdtempSync(require('path').join(require('os').tmpdir(), 'wtguide-')); console.log = () => {};
const fs = require('fs'), path = require('path'), { FIELDS } = require('../src/data/fields'), { R } = require('../src/records/definitions');
const T = { s: 'text', n: 'number', b: 'yes/no', d: 'date', t: 'time', a: 'list of ids', l: 'list of texts', f: 'files', y: 'leave types' };
const spec = (o, change) => Object.entries(o).map(([k, x]) => '`' + k + '` ' + T[x.t] + (x.need && !change ? ' **(needed)**' : '')).join(', ');
const NOTE = { T: 'Status steps: Pending → Accepted / Rejected → In Progress → On Hold / Completed; own work starts as Approval.', A: '`id` is `<date>_<employeeId>`. POST adds a day or changes it. Status: P present, A absent, L leave, PL planned on duty. Your own check-in and check-out are always recorded at the real time. Never deleted.', C: 'Messages: `GET` and `POST /api/chats/:id/messages` (`text`, `files`), `DELETE /api/chats/:id/messages/:messageId`.', L: 'The alternative and an approver each send `status` Approved or Rejected (and `note`).', PJ: 'The project name is its id. PATCH `name` renames it, tasks included.', SAL: 'The employeeId is the id.', pol: 'One record: `GET` and `PATCH /api/leave-policy`.', K: 'PATCH `answer`: accept or decline; `status`: Ended.', M: 'PATCH `join`: true, or `status`: Cancelled.' };
let o = `# API: one address for every kind of data

*Made by \`npm run api-guide\`.* Everything goes through the same rules as the pages: you see and change only what your role allows.

| To | Send |
|---|---|
| View all | \`GET /api/tasks\` |
| View one | \`GET /api/tasks/:id\` |
| Add | \`POST /api/tasks\` |
| Change some fields | \`PATCH /api/tasks/:id\` |
| Delete | \`DELETE /api/tasks/:id\` |

- **Sign in first:** \`POST /api/login\` with \`{"u":"username","p":"password"}\`, then send the cookie you get back with every request.
- **When adding, changing or deleting,** also send the headers \`X-Requested-With: wt\` and \`Content-Type: application/json\`.
- **Choose what you see:** \`?status=Pending&assignedTo=7\` · \`?from=2026-12-01&to=2026-12-31\` · \`?q=robot\` · \`?sort=-dueDate\` · \`?limit=50&skip=100\` (200 at a time unless you ask, at most 2000).
- **Answers:** a list is \`{total, skip, limit, items}\`. A mistake is \`{error}\` with 400 (wrong value), 401 (sign in), 403 (not allowed), 404 (not found) or 409 (already exists). \`notChanged\` lists fields you may not change.
- **Files** are sent as \`{"name":"a.pdf","data":"data:application/pdf;base64,…"}\`, at most 3 of 2 MB.
- \`GET /api\` lists all addresses.

## Where it is stored
In Supabase / Postgres, table \`wt_store\` holds all records (one row, column \`data\`), \`wt_blobs\` the uploaded files and photos, and \`wt_seen\` who is online. Passwords are stored scrambled and have no address for viewing. Without a database everything is in the \`data\` folder.

`;
for (const c of Object.keys(R)) { const F = FIELDS[c], d = R[c]; o += `## /api/${F.path}\n` + (NOTE[c] ? NOTE[c] + '\n\n' : '') + `- **View:** ${(c === 'A' ? ['id', ...F.row.names] : c === 'C' ? F.full.names.filter(n => n !== 'messages').concat('messageCount') : F.full.names).map(n => '`' + n + '`').join(', ')}\n` + (d.post ? `- **Add:** ${spec(d.post)}\n` : '') + (d.patch ? `- **Change:** ${spec(d.patch, true)}\n` : '') + `- **Delete:** ${d.del ? 'yes, when your role allows it' : 'no'}\n\n`; }
fs.writeFileSync(path.join(__dirname, '..', '..', 'API.md'), o); fs.rmSync(process.env.DATA_DIR, { recursive: true, force: true }); process.exit(0);
