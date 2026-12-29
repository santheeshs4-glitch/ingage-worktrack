# Work Tracker

Task allocation, attendance, leave, chat and file sharing, with separate HR and CEO dashboards.
Needs Node.js 22.24 or newer (https://nodejs.org).

## Run in VS Code
Open this folder in VS Code, then press **F5** (pick *Work Tracker* or *Work Tracker (demo users)*), or run `npm start` in the terminal. Then open http://localhost:3000.

## Run
1. Install Node.js 22.24 or newer.
2. Open a terminal in this folder and run (the first line only once):

       npm install
       npm start

3. Open http://localhost:3000 in your browser.

First login: **admin / admin123** (you will be asked to change it).

Users created automatically on first run (everyone is asked to change the default password):

| Person | Username | Password |
|---|---|---|
| Admin (separate system account, not in the reporting line) | admin | admin123 |
| CEO (head of the organization) | ceo | ceo123 |
| Sri Harsha (VP) | sriharsha | manager123 |
| Babu (General Manager) | babu | manager123 |
| Jeyaram (Program Manager) | jeyaram | lead123 |
| Abishek V (Team Lead) | abishek | lead123 |
| HR | hr | hr123 |
| Team members: abinesh, madhan, silambarasan, deepika, dhivya, divya, gunaseelan, pooja, rajashree, santheesh, pavithra | same as name | emp123 |
| Bhargavi (Team Lead) | bhargavi | lead123 |
| Selvakumar (Team Lead) | selvakumar | lead123 |
| Pradeepa, Pooja V (Bhargavi's team) | pradeepa, poojav | emp123 |
| Visnupriya (Selvakumar's team) | visnupriya | emp123 |

Reporting line: CEO → Sri Harsha (VP) → Babu → Jeyaram → team leads (Abishek, Bhargavi, Selvakumar) → their team members. HR reports to the CEO.
**Admin** is a separate system account: it can change everything but is not part of the reporting line, so the CEO is the head of the organization.

**Existing data (before this change)** is converted once, automatically, the next time the server starts: the person who used the `admin` login (Sri Harsha) becomes **VP** under the CEO and now signs in as **`sriharsha`**, keeping all their tasks, chats and approvals; `admin` becomes the separate Admin account. Both keep the password the `admin` login had — change one of them in *My Profile*.
**Passwords:** anyone who signs in with a default password (or their own username as password) must choose their own before they can use the site; there is no skip, and the server refuses everything else until then. With any other password that Admin/HR gave them, they are asked too, but can press *Skip for now*. Changing a password signs the person out on all other devices. Everyone can change their password any time with **🔑 Change password** in *My Profile* (at least 6 characters, different from the current one). If someone forgets their password, Admin or HR sets a temporary one under *Team Members → Edit*.
Role titles show in full, e.g. **Vice President (VP)** for Sri Harsha. The logo is the ingage wordmark with **Work Tracking** under it, coloured to match the light or dark theme.
Bhargavi, Pradeepa, Pooja V, Selvakumar and Visnupriya are also added to an existing `data` folder the next time the server starts (only if that username is not there yet).
To start again from scratch, stop the server and delete the `data` folder.

To try it with sample users: `npm run demo`
(manager / manager123, program / program123, lead / lead123, emp / emp123, hr / hr123, ceo / ceo123)

## How it is built
The code is in two folders. They only talk to each other through the addresses under `/api` (see [API.md](API.md)).

    frontend/               what runs in the browser
      index.html            the page; lists the css and js files in their order
      css/                  the look, one file per part (login, chat, calendar, theme …)
      js/                   the pages, one folder per part (tasks, leave, attendance, chat, meetings …)
      images/, sounds/      logo; your own alert sounds
    backend/                what runs on the server
      server.js             starts it
      src/config.js         all settings (.env)
      src/app.js            the web server (Express)
      src/routes/           the /api addresses: sign-in, live updates, photos and files, records
      src/rules/            who may see and change what, one file per kind of record
      src/records/          what the /api addresses accept and show
      src/services/         sessions, online status, missed calls and reminders, sounds
      src/data/             the data, first data, files, and stores/ (Supabase / Postgres; data/db.json until it is connected)
      scripts/              connect to Supabase, copy data, backup, API guide
    tests/                  npm test
    api/index.js            entry for Vercel
    data/, .env             your data and settings (never shared, never in git)

**Changing something:** a rule about who may do what → `backend/src/rules/`. A page → `frontend/js/`. A colour or size → `frontend/css/`. A new js or css file must also be listed in `frontend/index.html`.
The server joins the css and js files into one of each and packs them, so the page loads quickly; a change shows after reloading the page. After a change in `backend/`, restart the server (or use `npm run dev`, which does it by itself).

Built with Node, Express and Supabase (Postgres); the pages are plain JavaScript.

## Keep the data in Supabase
1. In Supabase, open your project → **Connect** → **Transaction pooler** (port 6543) → copy the address.
2. Stop the server and run `npm run connect:supabase`. Paste the address and type the database password (not shown). When the connection works it is saved in `.env` as `DATABASE_URL` (never share this file). Nothing in the database is changed.
3. **Only if the database is empty:** `npm run import:supabase` copies the data of this computer into it (`data/` is only read, never changed).
4. `npm start` – it should say *Data is saved in the Supabase / Postgres database*.

If this is the database of the live site, this computer then works with the **live data**.
If the database already has data, the import leaves it as it is; `npm run import:supabase -- --replace` **overwrites the whole database** with the data of this computer (a backup is made first).

- **Backup:** `npm run backup` saves everything in `backups/<date>/`. Do this regularly. Keep the folder private.
- **Going back to files:** empty `DATABASE_URL`. The site then uses `data/db.json` as it was on the day of the copy; to keep newer work, first replace the contents of `data/` with the latest backup.
- The tables `wt_store`, `wt_blobs` and `wt_seen` are made automatically, with row level security on and no policies, so Supabase's public API cannot read them. Don't edit them by hand while the server runs.
- With Supabase the pages check for changes every few seconds instead of keeping an open connection.

## Add the HR and CEO logins
Sign in as admin → Team Members → Add employee → choose the role **HR** or **CEO**, set a username and password.
Everyone signs in on the same page; the role decides which menu and dashboard they get.

## Settings (optional environment variables)
- `PORT` (default 3000), `HOST` (default 0.0.0.0)
- `MEET_URL` video-room address for calls and meetings (default https://meet.jit.si/)
These can also be written in `.env`.
- `DATABASE_URL` (or the `POSTGRES_…` settings that the Supabase integration adds in Vercel) — see *Keep the data in Supabase*
- `DATA_DIR` where `db.json` is saved when no database is used (default `./data`) — back this folder up
- `COOKIE_SECURE=1` when the site is served over HTTPS

## Notes
- Passwords are stored hashed on the server and never sent to the browser.
- Uploaded files are kept in `data/blobs`, or in the `wt_blobs` table of the database. Limit is 2 MB per file (photos are shrunk automatically).
- To use from other computers, share `http://<this-computer-ip>:3000`, or put it behind HTTPS (nginx, Caddy) for internet use.

## Holidays & Compensatory Off
- **Holidays** page (all roles): Year view (12 coloured mini calendars with holiday names, any year, Print button; HR can copy fixed-date holidays to a new year), Month view and List. Holidays are red, restricted holidays amber, and the leave of the selected person is coloured by type. Only HR can add, edit or remove holidays and restricted holidays. The **2027 holiday list** (11 holidays including **Christmas Day, 25 Dec 2027**, and 5 restricted holidays) is added automatically.
- **Compensatory Off** is a leave type. Employees claim it under *Leave > Leave Balance* (worked on a holiday or weekend), a manager/Admin/HR approves it (never your own claim), then it can be taken as leave within 90 days. Approvers can also grant it directly under *Leave > Approvals*.

## Dashboard: click to open
Every tile and card on every dashboard (Admin, CEO, HR, managers, team leads, employees) opens the matching page: task tiles open the task list already filtered (Completed, In progress, Assigned, **Overdue**), attendance tiles open attendance (the team view for managers, the HR desk for HR and the CEO), leave tiles open leave or the approvals list, people tiles open the team, department charts open Departments. Buttons inside a card still do their own thing. The *Overdue* filter shows as a ⏰ chip you can clear.

## Projects & tasks: assigning, editing, hold, filters
- **Assign by team.** *+ New Task* shows everyone in your scope grouped by team (department). Click a team chip (e.g. **Development**) to select the whole team, tick **Team members only** to leave out leads, tick a few people, or pick one person. Each person gets their own copy and a notification. When you assign, a **"Task assigned successfully"** pop-up says who got it (e.g. *everyone in your team (11 people)*, *2 of 11 in Development*).
- **Edit projects.** Every project card has a ✎ button: name, description, **deadline** and an optional project team (a shortcut when assigning tasks). Renaming a project moves its tasks with it. A project can be deleted once it has no tasks. Cards show the deadline, who set the project up, and turn red when overdue.
- **Edit tasks.** In *Projects & Tasks* use **✎ Edit** (or open the task): title, person, project, priority, **deadline**, hours, instructions. Changing the deadline or details notifies the assignee.
- **Reassign.** Choose another person (with an optional reason). The *previous* employee is notified "X reassigned your task … to Y", the new person is notified of the new task, and the task restarts as *Assigned*. You can only assign inside your own team (enforced on the server).
- **On hold.** An employee can press **⏸ Hold** on an accepted / in-progress task (a reason is required) and **▶ Resume** later. The assigner is notified; held work does not count toward workload and does not trigger due-date reminders.
- **Date filter.** Task lists (*Projects & Tasks*, *My Tasks*, *All Employees' Tasks*) have a date bar: **Today / This week / This month** with ‹ › arrows to move to earlier or later periods, or a **Custom** from–to range, by **due date** or **assigned date**.

## Supporting person on a task
When assigning (or editing) a task, add up to **3 supporting people** from your team under *Supporting person*. They are notified (also when the assignee accepts it), see the task in *My Tasks* with a **🤝 Supporting** badge and can start it, update progress, put it on hold and complete it, so work continues if the assignee is away. Only the assignee accepts or rejects a new task – the person who assigned it gets a notification either way (clicking it opens the task); only the person who assigned it (or their managers) can change who supports it.

## Filters: assigned date and due date
In *Projects & Tasks* and *My Tasks*, **Assigned date** and **Due date** filter by the chosen period (this week, this month or custom dates); choosing a date type without a period uses this month. Older tasks without a stored assigned date use the date they were created.

## Dark / light mode
Use the 🌙 / ☀️ button in the top bar. Your choice is remembered in that browser; until you choose, the site follows your device's setting.

## Meetings
- **Meetings** page (all roles): *+ Schedule meeting* → title, date, start time, duration, people to invite (search, select all), optional link and agenda. Tabs: Today / Upcoming / Past. Today's meetings also show on every dashboard, and the top bar shows your next meeting with a **Join** button.
- Invitees get a notification when invited, rescheduled or cancelled. Only the organiser (or Admin) can edit, cancel or delete; meetings are visible only to the people in them.
- **Teams-style ring:** 5 minutes before the start you get a reminder. At the start time, if you have not joined, a *Meeting started* card appears with a ringtone, flashing tab title and (if enabled) a desktop alert, with **Join now / Snooze 2 min / Dismiss**. It repeats every 2 minutes until you join, dismiss, or the meeting ends. If you open the app mid-meeting it rings straight away. Use *Test ringtone* on the Meetings page to check your sound.
- Browsers only allow sound after you have clicked on the page once; if blocked, the card says so and a click turns it on. The ring respects the *Sound* switch in the 🔔 panel.
- **Google Meet (default):** in *Schedule meeting* choose **🎥 Google Meet**, click **Create Google Meet** (opens meet.google.com/new – sign in with your Google account), copy the link Google shows and paste it (the site checks it is a meet.google.com link). Everyone invited gets **📹 Join Google Meet** – a direct link that opens the meeting itself in a new tab (Meetings list, meeting details, the reminder ring and the top bar). Choose **🏢 In person** for meetings without a link, or **🔗 Other link** for Teams / Zoom. **Join** records who joined and when (the organiser sees it in the meeting details).

## Calls
- **Calls** page (all roles): search a teammate and press 📞 (audio) or 📹 (video). You can also call from the top of any chat (one person, or everyone in a group). *Recent calls* shows outgoing, incoming and missed calls with a call-back button.
- The person called gets an **incoming-call card** (Accept / Decline) with a phone ringtone, a flashing tab title and, if enabled, a desktop alert. You hear a softer ringback while you wait. An unanswered call becomes a **missed call** after a minute and the person gets a notification.
- **Calls use Google Meet.** The first time you call, the site asks for your Google Meet room once: click **🎥 Create Google Meet**, copy the link Google shows and paste it (**Save and call**). Every call you make then opens your Meet room, and the person you call joins it by pressing Accept (you let them in from Meet). Change the room any time in *My Profile → My Google Meet room*.
- A green **In call** bar with a timer, *Rejoin* and *End call* stays on top of the site. A call is ringing about 1–3 seconds after you press the button.

## Sounds
Four different sounds, all made in the browser: a short two-note chime for notifications and chat, a marimba tune for meetings, a **Teams-style bell melody for incoming calls**, and a soft ringback the caller hears. The *Sound* switch in the 🔔 panel turns all of them on or off. Previews you can play without running the site are in `sound-previews/`.

**Use your own sounds:** put `call.mp3`, `meeting.mp3`, `notification.mp3` and/or `ringback.mp3` (mp3, ogg, wav or m4a) in the `frontend/sounds/` folder and reload. A file replaces the built-in sound of that name. Use only audio you have the right to use.

Browsers only allow sound after you have clicked on the page once. If a page was restored without a click, a small "Click anywhere once to turn on call & meeting sounds" note appears until you do.

## Rings on time, even in a background tab
The site keeps a live connection to the server (it tells your browser the moment a call or meeting changes, and ticks at the start of every minute). Browsers slow down background tabs' timers, but not this connection, so calls and meeting starts are picked up on time while you work in another tab. Keep the tab open (a tab the browser has put to sleep or closed cannot ring).

## Tagging people (@)
In a chat, type **@** (or press the ＠ button) and pick a name from the list: the full name is inserted and only that person is tagged and notified (so *@Pooja V* never also tags *Pooja*). Groups also offer **@everyone**. Tagged names are highlighted in the message, tagged people are alerted even if they muted the chat, and *Mentions* in Quick views lists them.

## Online status (Available / Busy / Away / Offline)
- **Your status:** use the button next to your name in the top bar. Choose **Available**, **Busy**, **Away** or **Appear offline** (stay signed in but look offline). The choice is remembered.
- **Automatic:** you show as **Available** while you are using the site and **Offline** once you close it (a few seconds later). **In a call** shows during a call. After 10 minutes with no mouse or keyboard on the page you show as **Away** until you are back (a status you chose yourself is never overridden).
- **Where it shows:** a coloured dot on each person's picture — green Available, red Busy / In a call, amber Away, grey ring Offline — in the chat list, chat header (with "last seen" for offline people; groups say how many are online), new chat and group pickers, @mention list, and the Calls page (online people first). Calling someone who appears offline warns you on the "Calling…" card.
- Status changes reach everyone instantly. (The existing green "checked in" dot on pictures elsewhere still means attendance.)

## Attendance corrections and permission rules
- **Request correction** (Attendance page): for a missed or wrong check-in / check-out in the last 60 days. The person enters the times and a reason; their manager (or anyone above them), Admin or HR approves or rejects it. Attendance changes only when it is approved. Nobody can approve their own request.
- **Own attendance:** check-in and check-out are recorded at the server's real time. Past days can only be changed through a request (this includes a past **On duty** day). Admin, HR and the CEO keep direct editing.
- **Leave:** the covering colleague can only accept or refuse covering; only an approver can approve. The yearly limit of each leave type (1 Jan – 31 Dec) is checked by the server too. Only a pending request can be cancelled.
- **Chat:** only the writer can delete a message, and only the group's creator or an Admin can change or delete a group.
- **Notifications** show who sent them.

## Tests
`npm test` runs all tests, a few at a time (`npm test -- chat` only those with "chat" in the name; own temporary data folder; your `data/`, `.env` and database are never touched).
To run them on Postgres, start a local test Postgres and set `TEST_DATABASE_URL` (every test uses its own schema); `npm run test:postgres` adds the restart, two-servers, import and backup checks.
Optional browser test (real UI, needs Playwright): `npm i -D playwright && npx playwright install chromium && npm run test:ui`.

## Profile photos (Teams-style)
- **Your photo:** *My Profile* → click the 📷 camera button on your picture and choose a JPG, PNG or WebP. The site crops it to a square and shrinks it to 256 px before uploading (pictures up to 15 MB are fine). **Remove photo** brings back your initials.
- **Admin / HR:** *Team Members* → **Edit** a person → camera button at the top of the form. HR can change photos of Program Managers, Team Leads and Employees; Admin can change anyone's.
- Your photo shows everywhere your initials did: top bar, chat list and messages, calls, meetings, team lists, with the Teams-style presence dot (green Available, red Busy / In a call, amber Away, grey Offline).
- **Contact card:** in a chat, click someone's picture to see their photo, title, status, email and phone, with **Chat**, **Call** and **Video** buttons.
- Photos are stored in `data/db.json` and served from `/api/photo/<id>` to signed-in users only; browsers cache them, and the address changes whenever a photo changes.

## HR can manage people
HR can add and edit Program Managers, Team Leads and Employees under *Team Members* (the server now allows what the HR screen offers). Only the Admin can add Managers, HR, CEO or change the Admin.

## Put it on Vercel
Vercel does not keep files, so the data must be in a database.

1. Set up Supabase as in *Keep the data in Supabase*.
2. In Vercel → **Settings → Environment Variables** add `DATABASE_URL` with the Transaction pooler address, or connect the Supabase integration, which adds the `POSTGRES_…` settings by itself.
3. **Redeploy** (Deployments → ⋯ → Redeploy).

Notes for Vercel
- Until a database is set, the site answers "The database is not connected yet".
- There is no always-open live connection on Vercel; pages check for changes every 3 seconds (every second during a call), so messages and calls arrive within a few seconds.
- Each file upload must stay under about 3 MB (Vercel's 4.5 MB request limit). Use a Drive link for bigger files.
- Attached files and photos are stored apart from the main data (`/api/file/...`, `/api/photo/...`), so page updates stay small. On your own computer they are kept in `data/blobs`.

## Organization: roles, departments, appraisals, salary
- **Role titles** (Team Members → Edit → *Role title*): CEO, SVP, VP, AVP / General Manager, General Manager, Program Manager, Project Manager, Master Trainer, Senior Trainer, Junior Trainer, Trainer, Intern. Each title sets a fixed **access level** that the server enforces:

  | Role title | Access level |
  |---|---|
  | CEO | CEO |
  | SVP, VP, AVP / General Manager, General Manager | Manager |
  | Program Manager, Project Manager | Program Manager |
  | Master Trainer, Senior Trainer | Team Lead |
  | Junior Trainer, Trainer, Intern | Employee |

  Admin sees the full list with what each level can do under **Roles & Access**. HR can give Program Manager, Team Lead and Employee access; higher levels are Admin-only.
- **Reporting line:** anyone ranked above a person can be their manager (CEO → SVP → VP → … → Trainer → Intern), never someone in their own team. The **Org chart** tab in *Team Members* (the CEO's *Organization* page) shows the whole tree from the CEO down; managers and team leads see their own part. Click a person for their contact card.
- **Departments** (Admin / HR): add, rename (moves its people and projects), set a head, remove when empty. Each department shows people, projects, open tasks, completion and work modes. Projects can belong to a department.
- **Work mode:** Onsite, Remote or **Hybrid**.
- **Daily tasks:** *+ New Task* → *Daily task* for everyday work that is not part of a project; they appear under **📅 Daily tasks** in Projects & Tasks.
- **Appraisals** (half-yearly, e.g. "2026 H2"): **only Admin, HR and the CEO** can see, write, finalize (Draft → Final) or delete them: rating 1–5, achievements, strengths and areas to improve. Managers, team leads and employees do not see appraisals, not even their own.
- **Salary** (Admin / HR edit, CEO views): basic, HRA, other allowances, PF, tax, other deductions. The monthly report works out working days (Monday–Saturday minus holidays), loss-of-pay days (approved *Loss of Pay* leave and days marked absent) and net pay. Everyone else sees only their own payslip (*My Salary*).
- **Reports → Excel:** tasks, projects, departments, attendance, people & hierarchy, leave, appraisals and (Admin / HR / CEO) salary, as real `.xlsx` files. Managers and team leads get the same reports for their own team.
  First choose the **report period**: *This week* / *Last week* (Monday–Sunday), *This month* / *Last month*, or *Custom* from–to dates. The tasks report then holds the tasks due, assigned or completed in that period; projects, attendance and leave reports also follow it, and the file name carries the dates (e.g. `tasks_2026-11-01_to_2026-11-30.xlsx`).
  The same card has filters: **From / To**, **Employee**, **Project**, **Status** and **Task name** (search). They narrow the *Task records* table below and the 📅 reports (the employee filter also applies to the attendance and leave reports); the chips underneath show the period and how many tasks, attendance records and leave fall in it. **✕ Clear filters** resets them.
- **Adding a person:** *Role title*, *Access level*, *Reports to*, *Department* and *Designation* (boxes marked ▾) can be picked from the list or typed. Clicking a box shows the whole list; anything new you type (a role title, department or designation) appears in the list next time. Typing an access level or a role title such as "vp" finds the matching access level; typing a name in *Reports to* finds that person (only people ranked above can be chosen; the CEO reports to nobody). A typed role title keeps the access level you choose; a typed new department is added to the Departments list. **Username and password are required** for every new person (password at least 6 characters); they can choose their own password after signing in.

## Attendance: on duty, active / idle time, staying signed in
- **On duty (outside the office):** trainers at a college, client visits and so on use **🚗 On duty** (Dashboard, or *Attendance → 🚗 On duty (any date)*). Choose the **date** – today checks you in now, a **past date** goes to your manager for approval (with the check-in and check-out times), a **future date** plans it ("On duty (planned)"; check in on that day as usual). Enter the **college name**, the **course name** (both remember earlier entries) and the **training day (Day 1 to 12)**. Their manager gets a notification. Attendance shows **On duty · 🏫 college · course · Day 3 of 12**; the attendance report has college, course and training day. No location or map is recorded.
- **Active and idle time:** while someone is checked in and the Work Tracker is open, each minute counts as *active* (mouse or keyboard used on the site in that minute) or *idle*. After **30 idle minutes** it asks "Are you still working?" (I'm back / Check out now). Attendance shows *Active … · Idle …*, also in the attendance report. **Work in other tabs and programs (automatic):** activity is counted in every tab and program with nothing to click. In Chrome and Edge the site uses the browser's idle detection (the browser may show its own one-time *Allow* prompt on your first click after signing in); a minute counts as idle only after 3 minutes with no mouse or keyboard anywhere on the computer. In other browsers, time in other tabs counts as active for up to an hour after you last used the Work Tracker. Minutes are never skipped: if the browser slows the page down in the background, the missed minutes are added; a long gap (computer asleep, browser closed) counts as idle.
- **Staying signed in:** closing the tab or browser, or restarting the computer, does not sign anyone out or check them out. *Remember me* is on by default (30 days); without it the sign-in lasts a day.
- **Work mode / work focus:** managers and team leads can change these for their own team, and HR for anyone except the Admin account (this was refused before, while the notification still went out).

## Files and self-assigned work
- **Any file type** can be shared (Word, PDF, images, HTML, EXE, ZIP …, up to 2 MB; use a Drive link for bigger files). Program and web files (.exe, .html, .js, .bat …) are marked **⚠ download only**: they are never opened inside the site.
- **Self-assigned work** can be changed after sending it: **✎ Edit** while it waits for approval (also on *All Employees' Tasks* for your own work), or **✎ Edit / ↻ Resubmit** after it was rejected. The approver is told about the change.

## Office time and company leave policy
- **Office time 10:00 – 19:00**, **Saturday and Sunday** are the weekly holidays (leave, attendance and salary count Monday–Friday). Checking in after 10:00 shows **Late**; checking out before 19:00 shows **Left early** (not for on-duty days). Admin can change the office time with the leave policy.
- **Planned leave** (Casual, Earned – personal work, bank visits, vacations) must be applied **at least 3 days in advance**. Anything later is **unplanned**: the form warns and the person must tick "I understand … will be deducted".
  - Unplanned leave on a **Monday** counts **Saturday, Sunday and Monday** (3 days for one Monday).
  - **Same-day** personal leave is charged **at least 3 days**.
  - The server works out the days and the deduction itself (it does not trust the browser) and uses Indian time.
- **Sick leave**: the form reminds to call the reporting manager in the morning and confirm by email. Office staff hand in the **signed leave form within 2 working days** of returning; sick leave over **2 days** needs a **medical certificate**. HR, Admin, CEO and Managers tick **Form received / Certificate received** in *Leave → All History*. Approved sick leave whose paperwork is late is shown as *Not considered – Loss of Pay* and counted as loss of pay in the salary report.
- **🖨 Form** on every leave prints a leave application form with signature lines (employee, reporting manager) for office staff.
- **Remote staff**: leave without approval is not considered – a day marked absent without approved leave is Loss of Pay.
- Approvals work as before: the alternative employee accepts, then an Admin, a Manager or the CEO approves (the CEO's approval was refused by the server before – fixed).
- **Idle 30 minutes:** only the **employee** gets a notification and the "Are you still working?" reminder. Managers are not notified; they see *Active · Idle* for their team in *Attendance → Team Attendance* (also in the attendance report).
- **Automatic check-out at 11:59 PM:** anyone who forgets to check out is checked out at **23:59** that day. Attendance shows *⏱ Auto check-out 23:59* and the attendance report says *(auto check-out)*.
- **Check out:** the button is orange so it stands out and follows the theme (solid orange in light mode, an orange outline in dark mode); hovering **Check out** shows when you checked in, the hours so far and when office time ends. Checking out before the end of office time asks for confirmation first (it is marked *Left early*).
- **Leave messages for Managers, Admin and the CEO:** they get leave messages (applications, cover requests, approvals, CC updates) in a separate **🏖️ leave inbox** next to the 🔔 bell, with its own unread count and a shortcut to the requests waiting for them. Those messages are not mixed into their bell. Everyone else sees their leave updates in the normal bell.
- **CC on leave (like email):** when applying, add up to 10 people under **CC – also inform**. They get a copy of the application and of the decision (approved, rejected, cancelled) and see the request in their leave history, marked "you are in CC". Only the applicant sets CC.

## Print and save as PDF
- Press **Ctrl+P** on any page to print it; in the print window choose **Save as PDF** to get a PDF.
- The printout shows only the page content on A4: the ingage logo, the page name, and "Printed <date> by <name>" at the top; no menu, top bar or buttons; tables print in full and rows are not split across pages.
- When a pop-up is open (payslip, leave form, meeting details …), only that pop-up is printed. The payslip and the leave form have their own **🖨 Print / PDF** button.
