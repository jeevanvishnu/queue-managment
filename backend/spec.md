# ClinicFlow Token Management System — Backend Specification

> **Status:** Approved (Phase 1 — Admin Portal)  
> **Stack:** Express 5 (`TypeScript`), Neon Postgres, Drizzle ORM, Zod, `bcrypt`, HTTP-only Cookie JWT, WebSocket (`websocket`), Swagger (`swagger-jsdoc` / `swagger-ui-express`)

---

## 1. Architecture & Coding Standards

Per `backend/AGENTS.md`:

- **Layer Order:** `controller -> service -> repository -> model` (controllers must never access the database directly).
- **Folder Structure (`backend/src/`):**
  - `config/` — database connection (Neon Postgres + Drizzle), Swagger setup, logger config
  - `models/` — Drizzle ORM schemas only
  - `repositories/` — database queries & mutations only
  - `service/` — business logic only
  - `controllers/` — HTTP request/response handling only
  - `routes/` — Express route definitions + Swagger JSDoc annotations
  - `app.ts` — Express middleware (`cors`, `cookie-parser`, `morgan`, `express.json`) & route mounting
  - `server.ts` — DB connection verification, HTTP server, and WebSocket server startup
- **Conventions:**
  - Strict TypeScript (no `any`).
  - Functions start with a verb (`getDashboardSummary`, `createStaffUser`, etc.); files in `camelCase`; classes in `PascalCase`.
  - Validation via `zod` on all request bodies, query params, and route params.
  - Passwords hashed with `bcrypt`.
  - Logging via `morgan` (HTTP) and `logger` (application); never use `console.log`.
  - Real-time updates pushed via WebSocket only.
  - Every endpoint uses `try/catch` or error middleware, returns proper HTTP status codes (`400`, `401`, `403`, `404`, `409`, `500`), and includes Swagger documentation.

---

## 2. Database Schema (Drizzle ORM / Neon Postgres)

### 2.1 `users` (Staff & Users)
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `firstName` | `varchar` | Doctor's first name (required) |
| `lastName` | `varchar` | Doctor's last name (required) |
| `email` | `varchar` (unique) | Required, login identifier |
| `phone` | `varchar` | Optional / default `—` |
| `passwordHash` | `varchar` | `bcrypt` hash |
| `role` | `enum` | `'Admin' | 'Receptionist' | 'Vitals Nurse' | 'Doctor'` |
| `assignedStation` | `varchar` | e.g., `'All Stations'`, `'Reception Desk 1'`, `'Vitals Bay 1'`, `'Room 201'` |
| `status` | `enum` | `'Active' | 'Disabled'` (default `'Active'`) |
| `lastLoginAt` | `timestamp` | Updated on successful sign-in |
| `createdAt` | `timestamp` | Default `now()` |
| `updatedAt` | `timestamp` | Default `now()` |

### 2.2 `doctors`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `firstName` | `varchar` | Doctor's first name (required) |
| `lastName` | `varchar` | Doctor's last name (required) |
| `qualification` | `varchar` | e.g., `'MD, Internal Medicine'` |
| `specialty` | `varchar` | e.g., `'General Medicine'`, `'Cardiology'` |
| `room` | `varchar` | e.g., `'Room 201'` |
| `shiftHours` | `varchar` | e.g., `'08:30 – 16:30'` |
| `tokenPrefix` | `varchar` (unique) | Auto-generated unique initials prefix (e.g., `'JV'`, `'JAV'`) |
| `status` | `enum` | `'Available' | 'In Consultation' | 'On Break' | 'Offline'` |
| `linkedUserId` | `uuid` (FK -> `users.id`, nullable) | Links doctor profile to a Doctor staff login |
| `createdAt` | `timestamp` | Default `now()` |
| `updatedAt` | `timestamp` | Default `now()` |

### 2.3 `tokens`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `tokenNumber` | `varchar` | e.g., `'CR01'`, `'JV01'`, `'VT01'` (unique per `tokenDate`) |
| `tokenDate` | `varchar` | UAE operational date (`YYYY-MM-DD`, resets daily at `06:30` `Asia/Dubai`) |
| `patientName` | `varchar` | Required |
| `patientMeta` | `varchar` (nullable) | Age, phone, MRN, or comments (default `null`) |
| `visitType` | `enum` | `'Walk-in' | 'Appointment'` |
| `stage` | `enum` | `'Reception' | 'Vital Signs' | 'Consultation' | 'Completed'` |
| `status` | `enum` | `'Waiting' | 'In Progress' | 'On Hold' | 'Delayed' | 'Completed'` |
| `assignedTo` | `varchar` | Desk, Bay, or Doctor name |
| `doctorId` | `uuid` (FK -> `doctors.id`, nullable) | Assigned doctor during/for consultation |
| `vitals` | `jsonb` (nullable) | `{ bp, temp, hr, spo2, weight? }` |
| `consultationNotes` | `text` (nullable) | Doctor notes |
| `slotDate` | `varchar` (nullable) | For appointments |
| `slotTime` | `varchar` (nullable) | For appointments |
| `issuedAt` | `timestamp` | Default `now()` |
| `stageUpdatedAt` | `timestamp` | Used to compute wait time |
| `completedAt` | `timestamp` (nullable) | Set when stage becomes `'Completed'` |

### 2.4 `role_permissions`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `varchar` (PK) | e.g., `'perm-1'` .. `'perm-6'` |
| `capability` | `varchar` | Display title |
| `description` | `varchar` | Capability description |
| `adminEnabled` | `boolean` | Locked `true` |
| `receptionistEnabled` | `boolean` | Toggleable |
| `vitalsNurseEnabled` | `boolean` | Toggleable |
| `doctorEnabled` | `boolean` | Toggleable |

---

## 3. Phase 1 Features & API Endpoints

### 3.1 Authentication (HTTP-Only Cookie JWT)
- `POST /api/auth/login` — Verify email + password (`bcrypt`), reject `Disabled` users (`403`), update `lastLoginAt`, and set an **HTTP-only cookie** containing the signed JWT.
- `POST /api/auth/logout` — Clear the HTTP-only auth cookie.
- `GET /api/auth/me` — Return current authenticated staff user & effective role permissions.
- **Auth & RBAC Middleware:** Protect all `/api/dashboard/*`, `/api/tokens/*`, `/api/roles/*`, `/api/users/*`, and `/api/doctors/*` routes; verify JWT cookie and check `role_permissions` for the user's role.

### 3.2 Admin Operations Dashboard (`/admin`)
- `GET /api/dashboard/summary`
  - Returns today's KPI counts:
    - `totalTokensToday` (plus % delta vs. yesterday)
    - `walkInTokens` (count + share %)
    - `appointmentTokens` (count + share %)
    - `currentlyPending` (count of non-completed tokens + `avgWaitMinutes` + SLA indicator)
  - Returns stage counts (`Reception`, `Vital Signs`, `Consultation`, `Completed`).
- `GET /api/dashboard/tokens`
  - Query filters: `stage`, `visitType` (`Walk-in` | `Appointment`), `assignedTo` (bottleneck filter).
  - Returns live token list with computed `waitMinutes`.
- `POST /api/tokens`
  - Creates a new token (`Walk-in` or `Appointment`), validates UAE working hours (`06:30`–`23:00` `Asia/Dubai`), auto-generates a unique per-day `tokenNumber` (doctor `tokenPrefix` + `01` when `doctorId` is set, or `VT01` otherwise), sets initial stage (`Reception`) and status (`Waiting`), and broadcasts via WebSocket.
- `PATCH /api/tokens/:id/stage`
  - Advances/updates token stage (`Reception -> Vital Signs -> Consultation -> Completed`), updates `stageUpdatedAt` (and `completedAt` if `Completed`), and broadcasts update via WebSocket.
- `GET /api/dashboard/bottlenecks`
  - Returns bottleneck rows for `Reception`, `Vital Signs`, and each doctor (`waitingCount`, `avgWaitMinutes`, `oldestPendingToken`, `loadPct` based on capacity, sorted by `waitingCount` descending).

### 3.3 Role Management (`/admin/roles`)
- `GET /api/roles/summary`
  - Returns the 4 roles (`Admin`, `Receptionist`, `Vitals Nurse`, `Doctor`) with active login counts (`status = 'Active'`).
- `GET /api/roles/permissions`
  - Returns all capabilities and their boolean matrix per role.
- `PATCH /api/roles/permissions/:id`
  - Updates a capability toggle for a given role (`Receptionist`, `Vitals Nurse`, `Doctor`).
  - **Rule:** `Admin` permissions are locked (`true`) and cannot be toggled off (`400` if attempted).

### 3.4 Staff & Users Management (`/admin/users`)
- `GET /api/users`
  - Query filters: `role` (`Admin` | `Receptionist` | `Vitals Nurse` | `Doctor`), `status` (`Active` | `Disabled`), `search` (matches `name`, `email`, `assignedStation`).
  - Never returns `passwordHash`.
- `POST /api/users`
  - Creates a new staff member; validates unique email (`409` on duplicate), hashes initial password (min 6 chars) with `bcrypt`.
  - **Doctor Sync:** If `role === 'Doctor'`, automatically creates a linked `doctors` record (`firstName`, `lastName` split from `user.name`, `room` from `assignedStation`, `status: 'Available'`, `linkedUserId`).
- `PATCH /api/users/:id`
  - Updates name, email, phone, role, assignedStation, status, and optional password reset.
  - **Doctor Sync:** If `role === 'Doctor'` and a linked `doctors` record exists, automatically updates its `firstName`, `lastName`, `room` (`assignedStation`), and `status` (`Offline` if disabled). If role changed to `'Doctor'` without a linked record, creates one.
- `PATCH /api/users/:id/status`
  - Toggles or sets `Active` / `Disabled`. If `role === 'Doctor'`, sets linked doctor `status` to `'Offline'` when disabled or `'Available'` when re-enabled.

### 3.5 Doctors Management (`/admin/doctors`)
- `GET /api/doctors`
  - Returns summary counts (`totalDoctors`, `availableNow`, `inConsultation`, `onBreakOrOffline`) and doctor list with live `queueLoad` (count of active `Consultation` tokens).
  - Query filters: `status` (`Available` | `In Consultation` | `On Break` | `Offline`), `search` (matches `firstName`, `lastName`, `specialty`, `room`).
- `POST /api/doctors`
  - Creates a doctor profile accepting `firstName` and `lastName`, plus `qualification`, `specialty`, `room`, `shiftHours`, optional `status`, and optional `linkedUserId`.
- `PATCH /api/doctors/:id`
  - Updates doctor profile (`firstName`, `lastName`, `qualification`, `specialty`, `room`, `shiftHours`, availability `status`, or `linkedUserId`).
- `DELETE /api/doctors/:id`
  - Deletes a doctor profile.
  - **Rule:** Block deletion (`409`) if the doctor currently has active (non-completed) tokens in their queue.

---

## 4. Staff Operational Portals (User Side)

### 4.1 Receptionist Console (`/reception`)
- `GET /api/reception/summary`
  - Returns `waitingAtReception`, `nowCalling` (active `In Progress` token number or `null`), and `sentToVitalSigns` (count of tokens in `Vital Signs`, `Consultation`, or `Completed`).
- `GET /api/reception/queue`
  - Returns tokens in `stage = 'Reception'` ordered **FIFO** (`stageUpdatedAt ASC, issuedAt ASC`), with optional `visitType` filter (`All` | `Walk-in` | `Appointment`) and `appointmentWaitingCount`.
- `POST /api/tokens/reception`
  - Creates a new reception token in `stage = 'Reception'` (`status = 'Waiting'`) accepting `patientName` (required) and optional `comments` (defaults to `null`, stored in `patientMeta`), `visitType` (default `'Walk-in'`), validates UAE working hours (`06:30`–`23:00` `Asia/Dubai`), auto-generates `tokenNumber` (`CR01`, `CR02`, ...), and broadcasts via WebSocket. The token is **only handled by Reception** (**Call**, **Recall**, **Hold**, **Remove**) and does not move to `Vital Signs`.
- `POST /api/tokens/vital`
  - Creates a new token directly in `stage = 'Vital Signs'` (`status = 'Waiting'`), accepting `patientName`, optional `comments` (defaults to `null`, stored in `patientMeta`), `visitType` (default `'Walk-in'`), and `doctorId`, validates UAE working hours (`06:30`–`23:00` `Asia/Dubai`), auto-generates `tokenNumber` (doctor `tokenPrefix` + `01` when `doctorId` is set, or `VT01` otherwise), and broadcasts via WebSocket.
- `PATCH /api/tokens/:id/call`
  - Marks a token as `'In Progress'` at its current stage (and if another token is currently `'In Progress'` at that stage/station, handles single-active-call state). Broadcasts via WebSocket.
- `POST /api/tokens/:id/recall`
  - Broadcasts a WebSocket recall event for TV/audio display without changing token stage.
- `PATCH /api/tokens/:id/hold`
  - Sets token `status = 'On Hold'` and broadcasts via WebSocket.
- `DELETE /api/tokens/:id`
  - Removes/cancels a token from the reception queue and broadcasts via WebSocket.

### 4.2 Vital Signs Station (`/vitals`)
- `GET /api/vitals/summary`
  - Returns `waitingForVitals`, `inProgress` (active `In Progress` token number or `null`), and `forwardedToDoctors` (count of tokens in `Consultation` or `Completed`).
- `GET /api/vitals/queue`
  - Returns tokens in `stage = 'Vital Signs'` ordered **FIFO** (`stageUpdatedAt ASC, issuedAt ASC`).
- `PATCH /api/tokens/:id/transfer`
  - Transfers a token from `Vital Signs` to `Consultation` for a selected `doctorId`: sets `stage = 'Consultation'`, `status = 'Waiting'`, `doctorId`, `assignedTo = doctor.name`, updates `stageUpdatedAt`, and optionally saves `vitals` (`{ bp, temp, hr, spo2, weight? }`). Broadcasts via WebSocket.
- Uses shared token actions: `PATCH /api/tokens/:id/call`, `POST /api/tokens/:id/recall`, `PATCH /api/tokens/:id/hold`.

### 4.3 Doctor Consultation Console (`/doctor`)
- `GET /api/doctors/:id/console`
  - Returns KPIs (`myWaitingQueue`, `currentPatientToken`, `completedToday`), the active `'In Progress'` token (including `vitals`), and the doctor's waiting queue (`stage = 'Consultation'`, `doctorId = :id`, `status != 'In Progress'`) ordered **FIFO** (`stageUpdatedAt ASC, issuedAt ASC`).
- `PATCH /api/tokens/:id/complete`
  - Marks consultation as completed: sets `stage = 'Completed'`, `status = 'Completed'`, `completedAt = now()`, saves optional `consultationNotes`, updates the doctor's status to `'Available'`, and broadcasts via WebSocket.
- Uses `PATCH /api/tokens/:id/call` (also updates doctor's status to `'In Consultation'`) and `POST /api/tokens/:id/recall`.

---

## 5. Real-Time Updates (WebSocket)
- WebSocket server attached to the HTTP server in `src/server.ts`.
- Emits events on:
  - Token created / called / recalled / held / removed / transferred / completed
  - Doctor availability status changed
  - Role permission matrix updated

---

## 6. Deferred Features (Later Phases)
- **Kiosk & TV Display Management** (`/admin/kiosk` — kiosk devices, kiosk config, TV devices, TV layout config).

---

## 7. Decisions Locked In
1. **Authentication:** HTTP-only cookie JWT with RBAC middleware protecting admin/staff endpoints.
2. **Token Creation:** `POST /api/tokens` included for creating Walk-in and Appointment tokens.
3. **Doctors:** `avgConsultMinutes` removed from the doctor profile schema and endpoints.
4. **Doctor-User Sync:** Creating, updating, or disabling/enabling a `Doctor` user in Staff & Users automatically creates/updates the linked `doctors` record.
5. **Queue Ordering:** All operational queues (Reception, Vital Signs, and Doctor Consultation) strictly follow **FIFO** (`stageUpdatedAt ASC, issuedAt ASC`).
6. **Token Numbering, Daily Reset & UAE Working Hours:**
   - **Working Hours:** Token creation is only permitted between **6:30 AM and 11:00 PM** UAE time (`Asia/Dubai`, UTC+4); requests outside this window return `400`.
   - **Daily Reset:** Token sequences reset every day at **6:30 AM UAE time** (`tokenDate` = UAE operational date `YYYY-MM-DD`).
   - **Formats:** Reception tokens use `CR01`, `CR02`, ...; doctor-assigned tokens use the doctor's unique `tokenPrefix` + 2-digit sequence (e.g., `JV01` for `Jeevan Vishnu`); unassigned vital/general tokens use `VT01`, `VT02`, ....
   - **Doctor Prefix Collision Resolution:** Doctor prefixes are derived from first + last initials (stripping `Dr.`), and collisions (e.g., `Jayan Vishnu` when `JV` is already taken by `Jeevan Vishnu`) expand using subsequent letters of the first name (`JAV`, `JAYV`, ...) with a numeric fallback if needed.
   - **Uniqueness:** `(tokenNumber, tokenDate)` is enforced unique at both the service and database index levels.
