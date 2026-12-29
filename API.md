# API: one address for every kind of data

*Made by `npm run api-guide`.* Everything goes through the same rules as the pages: you see and change only what your role allows.

| To | Send |
|---|---|
| View all | `GET /api/tasks` |
| View one | `GET /api/tasks/:id` |
| Add | `POST /api/tasks` |
| Change some fields | `PATCH /api/tasks/:id` |
| Delete | `DELETE /api/tasks/:id` |

- **Sign in first:** `POST /api/login` with `{"u":"username","p":"password"}`, then send the cookie you get back with every request.
- **When adding, changing or deleting,** also send the headers `X-Requested-With: wt` and `Content-Type: application/json`.
- **Choose what you see:** `?status=Pending&assignedTo=7` · `?from=2026-12-01&to=2026-12-31` · `?q=robot` · `?sort=-dueDate` · `?limit=50&skip=100` (200 at a time unless you ask, at most 2000).
- **Answers:** a list is `{total, skip, limit, items}`. A mistake is `{error}` with 400 (wrong value), 401 (sign in), 403 (not allowed), 404 (not found) or 409 (already exists). `notChanged` lists fields you may not change.
- **Files** are sent as `{"name":"a.pdf","data":"data:application/pdf;base64,…"}`, at most 3 of 2 MB.
- `GET /api` lists all addresses.

## Where it is stored
In Supabase / Postgres, table `wt_store` holds all records (one row, column `data`), `wt_blobs` the uploaded files and photos, and `wt_seen` who is online. Passwords are stored scrambled and have no address for viewing. Without a database everything is in the `data` folder.

## /api/people
- **View:** `id`, `name`, `username`, `role`, `roleTitle`, `department`, `designation`, `email`, `phone`, `workMode`, `workFocus`, `managerId`, `status`, `joined`, `googleMeet`, `photoVersion`
- **Add:** `name` text **(needed)**, `username` text **(needed)**, `password` text **(needed)**, `role` text, `roleTitle` text, `department` text, `designation` text, `email` text, `phone` text, `workMode` text, `workFocus` text, `managerId` number, `status` text, `joined` date, `googleMeet` text
- **Change:** `name` text, `username` text, `password` text, `role` text, `roleTitle` text, `department` text, `designation` text, `email` text, `phone` text, `workMode` text, `workFocus` text, `managerId` number, `status` text, `joined` date, `googleMeet` text, `currentPassword` text
- **Delete:** yes, when your role allows it

## /api/tasks
Status steps: Pending → Accepted / Rejected → In Progress → On Hold / Completed; own work starts as Approval.

- **View:** `id`, `title`, `project`, `kind`, `assignedTo`, `assignedBy`, `supportingIds`, `priority`, `dueDate`, `status`, `progress`, `estimatedHours`, `instructions`, `note`, `fileRequired`, `selfAssigned`, `approverId`, `rejectReason`, `reopenReason`, `holdReason`, `statusBeforeHold`, `previousAssignee`, `reassignReason`, `times`, `files`, `completedFiles`, `history`
- **Add:** `title` text **(needed)**, `project` text **(needed)**, `assignedTo` number **(needed)**, `dueDate` date **(needed)**, `priority` text, `estimatedHours` number, `instructions` text, `supportingIds` list of ids, `fileRequired` yes/no, `files` files, `selfAssigned` yes/no, `approverId` number
- **Change:** `title` text, `project` text, `assignedTo` number, `dueDate` date, `priority` text, `estimatedHours` number, `instructions` text, `supportingIds` list of ids, `fileRequired` yes/no, `files` files, `selfAssigned` yes/no, `approverId` number, `status` text, `progress` number, `note` text, `completedFiles` files, `rejectReason` text, `reopenReason` text, `holdReason` text, `reassignReason` text
- **Delete:** yes, when your role allows it

## /api/attendance
`id` is `<date>_<employeeId>`. POST adds a day or changes it. Status: P present, A absent, L leave, PL planned on duty. Your own check-in and check-out are always recorded at the real time. Never deleted.

- **View:** `id`, `date`, `employeeId`, `status`, `checkIn`, `checkOut`, `late`, `leftEarly`, `autoCheckout`, `onDuty`, `place`, `course`, `dayNumber`, `activeMinutes`, `idleMinutes`, `corrected`, `enteredByHand`, `reminderSent`
- **Add:** `employeeId` number **(needed)**, `date` date **(needed)**, `status` text, `checkIn` time, `checkOut` time, `onDuty` yes/no, `place` text, `course` text, `dayNumber` number
- **Delete:** no

## /api/attendance-corrections
- **View:** `id`, `employeeId`, `date`, `checkIn`, `checkOut`, `reason`, `status`, `requestedAt`, `decidedBy`, `decidedOn`, `note`, `onDuty`, `place`, `course`, `dayNumber`, `before`
- **Add:** `date` date **(needed)**, `checkIn` time **(needed)**, `checkOut` time, `reason` text **(needed)**, `onDuty` yes/no, `place` text, `course` text, `dayNumber` number
- **Change:** `status` text, `note` text
- **Delete:** yes, when your role allows it

## /api/projects
The project name is its id. PATCH `name` renames it, tasks included.

- **View:** `name`, `description`, `dueDate`, `department`, `createdBy`, `memberIds`
- **Add:** `name` text **(needed)**, `description` text, `dueDate` date, `department` text, `memberIds` list of ids
- **Change:** `name` text, `description` text, `dueDate` date, `department` text, `memberIds` list of ids
- **Delete:** yes, when your role allows it

## /api/leaves
The alternative and an approver each send `status` Approved or Rejected (and `note`).

- **View:** `id`, `employeeId`, `type`, `fromDate`, `toDate`, `days`, `daysDeducted`, `unplanned`, `reason`, `status`, `appliedOn`, `alternativeId`, `alternativeDecision`, `alternativeDecidedBy`, `alternativeNote`, `approverDecision`, `approverId`, `approverNote`, `decidedBy`, `decidedOn`, `note`, `ccIds`, `formReceivedOn`, `certificateReceivedOn`
- **Add:** `type` text **(needed)**, `fromDate` date **(needed)**, `toDate` date, `reason` text **(needed)**, `alternativeId` number **(needed)**, `ccIds` list of ids
- **Change:** `type` text, `fromDate` date, `toDate` date, `reason` text, `alternativeId` number, `ccIds` list of ids, `status` text, `note` text, `formReceivedOn` date, `certificateReceivedOn` date
- **Delete:** yes, when your role allows it

## /api/permissions
- **View:** `id`, `employeeId`, `date`, `fromTime`, `toTime`, `minutes`, `reason`, `status`, `appliedOn`, `decidedBy`, `decidedOn`, `note`
- **Add:** `date` date **(needed)**, `fromTime` time **(needed)**, `toTime` time **(needed)**, `reason` text **(needed)**
- **Change:** `status` text, `note` text
- **Delete:** yes, when your role allows it

## /api/comp-offs
- **View:** `id`, `employeeId`, `workedOn`, `days`, `reason`, `status`, `decidedBy`, `updatedOn`, `note`
- **Add:** `workedOn` date **(needed)**, `days` number, `reason` text, `employeeId` number
- **Change:** `status` text, `note` text
- **Delete:** yes, when your role allows it

## /api/holidays
- **View:** `id`, `date`, `name`, `type`, `optional`
- **Add:** `date` date **(needed)**, `name` text **(needed)**, `type` text, `optional` yes/no
- **Change:** `date` date, `name` text, `type` text, `optional` yes/no
- **Delete:** yes, when your role allows it

## /api/notifications
- **View:** `id`, `toId`, `fromId`, `text`, `createdAt`, `read`, `type`, `page`, `section`, `link`
- **Add:** `toId` number **(needed)**, `text` text **(needed)**
- **Change:** `read` yes/no
- **Delete:** yes, when your role allows it

## /api/chats
Messages: `GET` and `POST /api/chats/:id/messages` (`text`, `files`), `DELETE /api/chats/:id/messages/:messageId`.

- **View:** `id`, `type`, `name`, `memberIds`, `createdBy`, `createdAt`, `lastMessageAt`, `readAt`, `mutedBy`, `favouriteOf`, `pinnedMessageIds`, `locked`, `messageCount`
- **Add:** `type` text **(needed)**, `memberIds` list of ids **(needed)**, `name` text
- **Change:** `name` text, `memberIds` list of ids, `pinnedMessageIds` list of texts, `read` yes/no, `muted` yes/no, `favourite` yes/no
- **Delete:** yes, when your role allows it

## /api/meetings
PATCH `join`: true, or `status`: Cancelled.

- **View:** `id`, `title`, `date`, `startTime`, `minutes`, `organiserId`, `invitedIds`, `link`, `note`, `status`, `joinedAt`, `createdAt`
- **Add:** `title` text **(needed)**, `date` date **(needed)**, `startTime` time **(needed)**, `invitedIds` list of ids **(needed)**, `minutes` number, `link` text, `note` text
- **Change:** `title` text, `date` date, `startTime` time, `invitedIds` list of ids, `minutes` number, `link` text, `note` text, `status` text, `join` yes/no
- **Delete:** yes, when your role allows it

## /api/calls
PATCH `answer`: accept or decline; `status`: Ended.

- **View:** `id`, `callerId`, `calledIds`, `video`, `link`, `chatId`, `startedAt`, `status`, `answers`, `answeredAt`, `endedAt`
- **Add:** `calledIds` list of ids **(needed)**, `video` yes/no, `link` text, `chatId` text
- **Change:** `answer` text, `status` text
- **Delete:** no

## /api/departments
- **View:** `id`, `name`, `headId`, `description`
- **Add:** `name` text **(needed)**, `headId` number, `description` text
- **Change:** `name` text, `headId` number, `description` text
- **Delete:** yes, when your role allows it

## /api/appraisals
- **View:** `id`, `employeeId`, `writtenBy`, `period`, `rating`, `goals`, `strengths`, `improvements`, `comments`, `status`, `createdAt`, `updatedAt`
- **Add:** `employeeId` number **(needed)**, `period` text **(needed)**, `rating` number **(needed)**, `goals` text, `strengths` text, `improvements` text, `comments` text, `status` text
- **Change:** `employeeId` number, `period` text, `rating` number, `goals` text, `strengths` text, `improvements` text, `comments` text, `status` text
- **Delete:** yes, when your role allows it

## /api/salaries
The employeeId is the id.

- **View:** `employeeId`, `gross`, `basic`, `hra`, `otherAllowance`, `pf`, `tax`, `otherDeductions`, `updatedAt`, `updatedBy`
- **Add:** `employeeId` number **(needed)**, `gross` number, `basic` number, `hra` number, `otherAllowance` number, `pf` number, `tax` number, `otherDeductions` number
- **Change:** `gross` number, `basic` number, `hra` number, `otherAllowance` number, `pf` number, `tax` number, `otherDeductions` number
- **Delete:** yes, when your role allows it

## /api/leave-policy
One record: `GET` and `PATCH /api/leave-policy`.

- **View:** `noticeDays`, `maxCasualDays`, `certificateAfterDays`, `officeStart`, `officeEnd`, `weeklyOffDays`, `checkoutReminder`, `leaveTypes`
- **Change:** `noticeDays` number, `maxCasualDays` number, `certificateAfterDays` number, `officeStart` time, `officeEnd` time, `checkoutReminder` time, `leaveTypes` leave types
- **Delete:** no

