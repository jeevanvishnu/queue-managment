# ClinicFlow Token Management System — Backend Specification

> **Status:** Approved (Phase 1 — Admin Portal & Staff Operations; Phase 2 — Kiosk, TV Display & Ads Management; Phase 3 — Kiosk `+971` Validation & Patient Visit Tracking)  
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
| `specialty` | `varchar` | e.g., `'General Medicine'`, `'Cardiology'` |
| `room` | `varchar` | e.g., `'Room 201'` |
| `shiftHours` | `varchar` | e.g., `'08:30 – 16:30'` |
| `tokenPrefix` | `varchar` (unique) | Auto-generated unique initials prefix (e.g., `'JV'`, `'JAV'`) |
| `status` | `enum` | `'Available' | 'In Consultation' | 'On Break' | 'Offline'` |
| `appointmentEnabled` | `boolean` | Default `false` (controls whether doctor appears in Appointment booking & kiosk) |
| `slotDurationMinutes` | `integer` | Default `30` (`15 | 20 | 30 | 60`) |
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
| `patientId` | `uuid` (FK -> `patients.id`, nullable, `onDelete: 'set null'`) | Optional link to registered patient record |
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
| `id` | `varchar` (PK) | e.g., `'perm-1'` .. `'perm-7'` |
| `capability` | `varchar` | Display title |
| `description` | `varchar` | Capability description |
| `adminEnabled` | `boolean` | Locked `true` |
| `receptionistEnabled` | `boolean` | Toggleable |
| `vitalsNurseEnabled` | `boolean` | Toggleable |
| `doctorEnabled` | `boolean` | Toggleable |

### 2.5 `display_settings`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `varchar` (PK) | Singleton key `'default'` |
| `kioskDisplayEnabled` | `boolean` | Default `true` (ON/OFF toggle for `/` self-service screen) |
| `kioskOfflineMessage` | `text` | Message rendered on `/` when `kioskDisplayEnabled = false` (never `404`) |
| `tvDisplayEnabled` | `boolean` | Default `true` (ON/OFF toggle for TV waiting screens) |
| `receptionTvEnabled` | `boolean` | Default `true` (ON/OFF toggle for `/reception-token`) |
| `doctorTvEnabled` | `boolean` | Default `true` (ON/OFF toggle for `/doctor-token`) |
| `tvOfflineMessage` | `text` | Message rendered on TV screens when toggled OFF (never `404`) |
| `layoutMode` | `enum` | `'Split View' | 'Stage-wise Board' | 'Doctor-wise Grid'` |
| `showRoomNumber` | `boolean` | Default `true` |
| `showDoctorName` | `boolean` | Default `true` |
| `showWaitEstimate` | `boolean` | Default `true` |
| `tickerEnabled` | `boolean` | Default `true` |
| `tickerText` | `text` | Optional scrolling ticker text |
| `chimeEnabled` | `boolean` | Default `true` |
| `voiceCalloutEnabled` | `boolean` | Default `false` |
| `refreshSeconds` | `integer` | `5 | 10 | 15` (default `5`) |
| `updatedAt` | `timestamp` | Default `now()` |

### 2.6 `ads`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `title` | `varchar` | Ad Title (required) |
| `mediaType` | `enum` | `'image' | 'video'` (Media Type) |
| `cloudinaryPublicId` | `varchar` | Cloudinary asset public ID for image/video management |
| `cloudinaryUrl` | `varchar` | Cloudinary `secure_url` returned after upload |
| `durationSec` | `integer` | Display duration in seconds (`3`–`120`, default `10`) |
| `displayTarget` | `enum` | `'all' | 'kiosk' | 'reception' | 'doctor' | 'floor'` (Display Screen) |
| `targetFloor` | `varchar(100)` (nullable) | Optional floor name when `displayTarget = 'floor'` (`null` = All Floors) |
| `active` | `boolean` | Default `true` (`Active` / `Inactive` toggle) |
| `sortOrder` | `integer` | Default `0` |
| `createdAt` | `timestamp` | Default `now()` |
| `updatedAt` | `timestamp` | Default `now()` |

### 2.6b `ad_bottom_texts`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `text` | `text` | Bottom Ads Screen Text (required) |
| `displayTarget` | `enum` | `'all' | 'kiosk' | 'reception' | 'doctor' | 'floor'` (controls which screens show this text) |
| `targetFloor` | `varchar(100)` (nullable) | Optional floor name when `displayTarget = 'floor'` (`null` = All Floors) |
| `active` | `boolean` | Default `true` |
| `sortOrder` | `integer` | Default `0` |
| `createdAt` | `timestamp` | Default `now()` |
| `updatedAt` | `timestamp` | Default `now()` |

### 2.6c `floor_assignments`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `floor` | `varchar(100)` | Free-text floor name or number (e.g., `'1st Floor'`) |
| `roomNo` | `varchar(100)` | Optional room number (e.g., `'Room 201'`, default `''`) |
| `specialist` | `varchar(255)` | Specialist or department name (required) |
| `doctorId` | `uuid` (FK -> `doctors.id`, nullable, `onDelete: 'set null'`) | Optional link to a doctor record |
| `doctorName` | `varchar(255)` | Doctor display name (required) |
| `active` | `boolean` | Default `true` |
| `sortOrder` | `integer` | Default `0` |
| `createdAt` | `timestamp` | Default `now()` |
| `updatedAt` | `timestamp` | Default `now()` |

### 2.7 `patients`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `patientName` | `varchar` | Required |
| `phone` | `varchar` | Required, normalized mobile number |
| `visitCount` | `integer` | Default `1`; incremented each time the returning patient generates a token |
| `lastVisitAt` | `timestamp` | Default `now()`, updated on each visit |
| `createdAt` | `timestamp` | Default `now()` |
| `updatedAt` | `timestamp` | Default `now()` |

- **Uniqueness:** Unique index on `(lower(trim(patientName)), phone)` so a returning user entering the same name and mobile number is matched directly.

### 2.8 `appointments`
| Column | Type | Notes |
| --- | --- | --- |
| `id` | `uuid` (PK) | Default `gen_random_uuid()` |
| `doctorId` | `uuid` (FK -> `doctors.id`, `onDelete: 'cascade'`) | Target appointment-enabled doctor |
| `patientId` | `uuid` (FK -> `patients.id`, nullable, `onDelete: 'set null'`) | Linked patient record |
| `patientName` | `varchar(255)` | Required |
| `phone` | `varchar(50)` | Normalized `+971` mobile number |
| `slotDate` | `varchar(10)` | `YYYY-MM-DD` |
| `slotTime` | `varchar(10)` | `HH:mm` (24-hour) |
| `status` | `enum` | `'Booked' | 'Checked-In' | 'Cancelled'` (default `'Booked'`) |
| `tokenId` | `uuid` (FK -> `tokens.id`, nullable, `onDelete: 'set null'`) | Linked Reception token generated on kiosk verification |
| `createdAt` | `timestamp` | Default `now()` |
| `updatedAt` | `timestamp` | Default `now()` |

---

## 3. Phase 1 Features & API Endpoints

### 3.1 Authentication (HTTP-Only Cookie JWT)
- `POST /api/auth/login` — Verify email + password (`bcrypt`), reject `Disabled` users (`403`), update `lastLoginAt`, and set an **HTTP-only cookie** containing the signed JWT.
- `POST /api/auth/logout` — Clear the HTTP-only auth cookie.
- `GET /api/auth/me` — Return current authenticated staff user & effective role permissions.
- **Auth & RBAC Middleware:** Protect all `/api/dashboard/*`, `/api/tokens/*`, `/api/roles/*`, `/api/users/*`, `/api/doctors/*`, `/api/admin/kiosk/*`, `/api/admin/tv/*`, `/api/admin/ads/*`, and `/api/admin/patients/*` routes; verify JWT cookie and check `role_permissions` for the user's role. Public display endpoints (`/api/display/*`) do not require staff authentication.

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
  - Query filters: `role` (`Admin` | `Receptionist` | `Vitals Nurse` | `Doctor`), `status` (`Active` | `Disabled`), `search` (matches `firstName`, `lastName`, `email`, `assignedStation`).
  - Never returns `passwordHash`.
- `POST /api/users`
  - Creates a new staff member; validates unique email (`409` on duplicate), hashes initial password (min 6 chars) with `bcrypt`.
  - **Doctor Sync:** If `role === 'Doctor'`, automatically creates a linked `doctors` record (`firstName`, `lastName`, `room` from `assignedStation`, `status: 'Available'`, `linkedUserId`).
- `PATCH /api/users/:id`
  - Updates `firstName`, `lastName`, email, phone, role, assignedStation, status, and optional password reset.
  - **Doctor Sync:** If `role === 'Doctor'` and a linked `doctors` record exists, automatically updates its `firstName`, `lastName`, `room` (`assignedStation`), and `status` (`Offline` if disabled). If role changed to `'Doctor'` without a linked record, creates one.
- `PATCH /api/users/:id/status`
  - Toggles or sets `Active` / `Disabled`. If `role === 'Doctor'`, sets linked doctor `status` to `'Offline'` when disabled or `'Available'` when re-enabled.

### 3.5 Doctors Management (`/admin/doctors`)
- `GET /api/doctors`
  - Returns summary counts (`totalDoctors`, `availableNow`, `inConsultation`, `onBreakOrOffline`) and doctor list with live `queueLoad` (count of active `Consultation` tokens).
  - Query filters: `status` (`Available` | `In Consultation` | `On Break` | `Offline`), `search` (matches `firstName`, `lastName`, `specialty`, `room`).
- `PATCH /api/doctors/:id`
  - Updates doctor profile (`firstName`, `lastName`, `specialty`, `room`, `shiftHours`, or availability `status`).
  - **RBAC:** Requires `perm-5` (full profile updates on any doctor) or `perm-7` (own `status` updates only when `doctor.linkedUserId` matches the authenticated user; `403` otherwise).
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
- `POST /api/tokens/report`
  - Creates a new Report token directly in `stage = 'Consultation'` (`status = 'Waiting'`), accepting `patientName` (required), `doctorId` (required), optional `comments` (defaults to `null`, stored in `patientMeta`), and `visitType` (default `'Walk-in'`). Validates UAE working hours (`06:30`–`23:00` `Asia/Dubai`), rejects `On Break` / `Offline` doctors (`400`), auto-generates `tokenNumber` (`RP01`, `RP02`, ...), sets `assignedTo` to the doctor's name, and broadcasts `token:created` via WebSocket so it reflects immediately on the selected doctor's dashboard.
- `POST /api/tokens/revisit`
  - Creates a new Revisit token directly in `stage = 'Vital Signs'` (`status = 'Waiting'`, `assignedTo = 'Vital Signs Bay 1'`), accepting `patientName` (required), optional `comments` (defaults to `null`, stored in `patientMeta`), `visitType` (default `'Walk-in'`), and optional `doctorId`. Validates UAE working hours (`06:30`–`23:00` `Asia/Dubai`), auto-generates `tokenNumber` (`RV01`, `RV02`, ...), and broadcasts `token:created` via WebSocket so it enters the Vitals queue first before Vitals assigns a doctor via `PATCH /api/tokens/:id/transfer`.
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

## 5. Phase 2 Features — Kiosk, TV Display & Ads Management

### 5.1 Admin Self-Service Kiosk Management (`/admin/kiosk` — Self-Service Kiosk Tab)
- `GET /api/admin/kiosk`
  - Returns current kiosk settings (`kioskDisplayEnabled`, `kioskOfflineMessage`).
- `PUT /api/admin/kiosk/config`
  - Updates kiosk settings, including the **Self-Service Display ON/OFF** toggle (`kioskDisplayEnabled`) and customizable `kioskOfflineMessage` shown on `/` when disabled. Broadcasts `kiosk:config_updated` via WebSocket.

### 5.2 Admin TV Waiting-Room Display Management (`/admin/kiosk` — TV Waiting-Room Display Tab)
- `GET /api/admin/tv`
  - Returns current TV display settings (`tvDisplayEnabled`, `receptionTvEnabled`, `doctorTvEnabled`, `tvOfflineMessage`, `layoutMode`, `showRoomNumber`, `showDoctorName`, `showWaitEstimate`, `tickerEnabled`, `tickerText`, `chimeEnabled`, `voiceCalloutEnabled`, `refreshSeconds`).
- `PUT /api/admin/tv/config`
  - Updates TV display settings, including **TV Waiting-Room Display ON/OFF** toggles (`tvDisplayEnabled`, `receptionTvEnabled`, `doctorTvEnabled`) and `tvOfflineMessage` shown on `/reception-token` and `/doctor-token` when disabled. Broadcasts `tv:config_updated` via WebSocket.

### 5.3 Admin Ads Management (`/admin/kiosk` — Ads Management Tab)
- `GET /api/admin/ads`
  - Lists all advertisements ordered by `sortOrder ASC, createdAt DESC`, with optional `displayTarget` (`all` | `kiosk` | `reception` | `doctor`) and `active` (`true` | `false`) query filters.
- `POST /api/admin/ads/upload`
  - Uploads an **image or video** directly to **Cloudinary** (`https://api.cloudinary.com/v1_1/<cloud_name>/<resource_type>/upload`) without installing any new npm packages: accepts Express built-in raw/JSON payload, validates image/video MIME type and size, signs the upload using Node.js `crypto` (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`), uploads via built-in `fetch` + `FormData`, and returns `{ cloudinaryUrl, cloudinaryPublicId, mediaType }`.
- `POST /api/admin/ads`
  - Creates a new advertisement accepting `title`, `mediaType` (`'image' | 'video'`), `cloudinaryUrl`, `cloudinaryPublicId`, `durationSec` (`3`–`120`), `displayTarget` (`'all' | 'kiosk' | 'reception' | 'doctor'`), and `active` (default `true`). Broadcasts `ads:updated` via WebSocket.
- `PATCH /api/admin/ads/:id`
  - **Edits** an existing advertisement (`title`, `mediaType`, `cloudinaryUrl`, `cloudinaryPublicId`, `durationSec`, `displayTarget`, `active`, `sortOrder`). If `cloudinaryPublicId` changes, destroys the previous asset in Cloudinary via its REST Destroy API. Broadcasts `ads:updated` via WebSocket.
- `PATCH /api/admin/ads/:id/status`
  - Toggles or sets an advertisement's `active` status (`Active` / `Inactive`) and broadcasts `ads:updated` via WebSocket.
- `DELETE /api/admin/ads/:id`
  - **Deletes** an advertisement and destroys its asset in Cloudinary (`cloudinaryPublicId`) via the Cloudinary REST Destroy API. Broadcasts `ads:updated` via WebSocket.
- `GET /api/admin/ads/bottom-texts`
  - Lists all bottom Ads Screen Text items ordered by `sortOrder ASC, createdAt DESC`, with optional `displayTarget` and `active` query filters.
- `POST /api/admin/ads/bottom-texts`
  - Creates a new bottom Ads Screen Text item (`text`, `displayTarget`, `active`, `sortOrder`). Broadcasts `ads:updated` via WebSocket.
- `PATCH /api/admin/ads/bottom-texts/:id`
  - Edits an existing bottom Ads Screen Text item (`text`, `displayTarget`, `active`, `sortOrder`). Broadcasts `ads:updated` via WebSocket.
- `DELETE /api/admin/ads/bottom-texts/:id`
  - Deletes a bottom Ads Screen Text item. Broadcasts `ads:updated` via WebSocket.

### 5.3b Admin Floor Management (`/admin/kiosk` — Floor Management Tab)
- `GET /api/admin/floors`
  - Lists all floor assignments ordered by `sortOrder ASC, createdAt DESC`, with optional `floor` and `active` query filters (`perm-6`).
- `POST /api/admin/floors`
  - Creates a floor assignment (`floor`, `specialist`, `doctorName`, optional `doctorId`, `active`, `sortOrder`). Broadcasts `floors:updated` via WebSocket.
- `PATCH /api/admin/floors/:id`
  - Updates an existing floor assignment (`floor`, `specialist`, `doctorId`, `doctorName`, `active`, `sortOrder`). Broadcasts `floors:updated` via WebSocket.
- `PATCH /api/admin/floors/:id/status`
  - Toggles or sets `active` status of a floor assignment. Broadcasts `floors:updated` via WebSocket.
- `DELETE /api/admin/floors/:id`
  - Deletes a floor assignment. Broadcasts `floors:updated` via WebSocket.

### 5.4 Public Display Endpoints (`/`, `/reception-token`, `/doctor-token`)
- `GET /api/display/kiosk`
  - **Always returns `200`** (never `404` when turned off).
  - Returns `{ displayEnabled, offlineMessage, config, ads, bottomTexts }` where `ads` and `bottomTexts` include only `active = true` items targeting `'all'` or `'kiosk'`.
  - When `kioskDisplayEnabled === false`, the `/` self-service screen renders `offlineMessage` instead of the token form or a `404` error.
- `POST /api/display/kiosk/tokens`
  - Public self-service token creation for `/`.
  - Rejects with `403` and `offlineMessage` if `kioskDisplayEnabled === false`.
  - Enforces UAE working hours (`06:30`–`23:00` `Asia/Dubai`).
  - **UAE `+971` Validation & Patient Visit Tracking:**
    - `mobile` is **required** and must be a valid UAE mobile number (`+971` followed by `5` and 8 digits, e.g., `+971501234567`, spaces allowed).
    - Normalizes `patientName` (trimmed) and `mobile` (whitespace stripped to `+9715XXXXXXXX`).
    - Checks `patients` for an existing record matching `(lower(trim(patientName)), phone)`:
      - **Returning user (match found):** Increments `visitCount` (`+1`) and updates `lastVisitAt`.
      - **New user (no match found):** Creates a new `patients` record (`visitCount = 1`, `lastVisitAt = now()`).
    - Broadcasts `patients:updated` and `token:created` via WebSocket, creates a `Reception` stage kiosk token (`KS01`, `KS02`, ...) linked to `patientId`, and returns `201` with `{ token }`.
- `GET /api/display/tv/reception`
  - **Always returns `200`** (never `404` when turned off).
  - Returns `{ displayEnabled, offlineMessage, config, rows, ads, bottomTexts }` where `displayEnabled = tvDisplayEnabled && receptionTvEnabled`, `rows` lists currently called (`status = 'In Progress'`) `Reception` tokens (`tokenNumber`, `counter`/`assignedTo`, `status`), and `ads` / `bottomTexts` include only `active = true` items targeting `'all'` or `'reception'`.
- `GET /api/display/tv/doctor`
  - **Always returns `200`** (never `404` when turned off).
  - Returns `{ displayEnabled, offlineMessage, config, rows, ads, bottomTexts }` where `displayEnabled = tvDisplayEnabled && doctorTvEnabled`, `rows` lists currently called (`status = 'In Progress'`) `Vital Signs` and `Consultation` tokens (`tokenNumber`, `room`, `doctor`, `status`), and `ads` / `bottomTexts` include only `active = true` items targeting `'all'` or `'doctor'`.
- `GET /api/display/floor/:floorSlug`
  - **Always returns `200`** (never `404` when turned off).
  - Returns `{ displayEnabled, offlineMessage, floor, rows, ads, bottomTexts }` where `rows` includes only `active = true` `floor_assignments` matching `floorSlug` (e.g., `1st-floor` -> `1st Floor`), and `ads` / `bottomTexts` include only `active = true` items targeting `'all'` or `'floor'` (either `targetFloor = null` for All Floors, or matching `floorSlug`).

---

## 6. Real-Time Updates (WebSocket)
- WebSocket server attached to the HTTP server in `src/server.ts`.
- Emits events on:
  - Token created / called / recalled / held / removed / transferred / completed
  - Doctor availability status changed
  - Role permission matrix updated
  - Kiosk settings updated (`kiosk:config_updated`)
  - TV display settings updated (`tv:config_updated`)
  - Advertisement created / edited / toggled / deleted (`ads:updated`)
  - Patient registered / visit count incremented / edited / deleted (`patients:updated`)

---

## 7. Phase 3 Features — Admin Patient Details Management (`/admin/patients`)

- `GET /api/admin/patients`
  - Lists registered patients ordered by `lastVisitAt DESC, createdAt DESC`, with optional `search` query filter (matches `patientName` or `phone`).
  - Returns `{ totalCount, patients }` where each row includes `id`, `patientName`, `phone`, `visitCount` (how many times the patient came), `lastVisitAt`, `createdAt`, and `updatedAt`.
- `PATCH /api/admin/patients/:id`
  - Edits a patient's `patientName`, `phone`, and/or `visitCount` (integer `>= 0`).
  - Enforces uniqueness on `(lower(trim(patientName)), phone)` (`409` on conflict) and returns `404` if not found.
  - Broadcasts `patients:updated` via WebSocket.
- `DELETE /api/admin/patients/:id`
  - Deletes a patient record (`404` if not found). Historical tokens keep their `tokenNumber` and `patientName` with `patientId` set to `null`.
  - Broadcasts `patients:updated` via WebSocket.

---

## 8. Decisions Locked In
1. **Authentication:** HTTP-only cookie JWT with RBAC middleware protecting admin/staff endpoints.
2. **Token Creation:** `POST /api/tokens` included for creating Walk-in and Appointment tokens.
3. **Doctors:** `avgConsultMinutes` removed from the doctor profile schema and endpoints.
4. **Doctor-User Sync:** Creating, updating, or disabling/enabling a `Doctor` user in Staff & Users automatically creates/updates the linked `doctors` record.
5. **Queue Ordering:** All operational queues (Reception, Vital Signs, and Doctor Consultation) strictly follow **FIFO** (`stageUpdatedAt ASC, issuedAt ASC`).
6. **Token Numbering, Daily Reset & UAE Working Hours:**
   - **Working Hours:** Token creation is only permitted between **6:30 AM and 11:00 PM** UAE time (`Asia/Dubai`, UTC+4); requests outside this window return `400`.
   - **Daily Reset:** Token sequences reset every day at **6:30 AM UAE time** (`tokenDate` = UAE operational date `YYYY-MM-DD`).
   - **Formats:** Kiosk tokens (`/`) use `KS01`, `KS02`, ...; reception tokens (`/reception`) use `CR01`, `CR02`, ...; doctor-assigned tokens use the doctor's unique `tokenPrefix` + 2-digit sequence (e.g., `JV01` for `Jeevan Vishnu`); unassigned vital/general tokens use `VT01`, `VT02`, .... (`KS`, `CR`, and `VT` are reserved and excluded from auto-generated doctor prefixes.)
   - **Doctor Prefix Collision Resolution:** Doctor prefixes are derived from first + last initials (stripping `Dr.`), and collisions (e.g., `Jayan Vishnu` when `JV` is already taken by `Jeevan Vishnu`) expand using subsequent letters of the first name (`JAV`, `JAYV`, ...) with a numeric fallback if needed.
   - **Uniqueness:** `(tokenNumber, tokenDate)` is enforced unique at both the service and database index levels.
7. **Kiosk & TV Offline Behavior:** Turning OFF the Self-Service Kiosk or TV Waiting-Room Display never returns `404`; public display endpoints return HTTP `200` with `displayEnabled: false` and the configured `offlineMessage` so the screen displays the maintenance/offline message cleanly.
8. **Zero-Dependency Cloudinary Ad Media Uploads:** Image and video uploads for Ads Management use Express built-in body/raw parsing, Node.js `crypto` signatures, and built-in `fetch` + `FormData` against the Cloudinary REST API (`cloudinaryUrl` and `cloudinaryPublicId`), without installing any additional npm packages.
9. **Kiosk `+971` Validation & Patient Visit Tracking (Phase 3):**
   - Public kiosk submissions on `/` require a valid UAE mobile number (`+971` followed by `5` and 8 digits).
   - New `(patientName, phone)` entries are registered in `patients` with `visitCount = 1`; returning `(patientName, phone)` entries increment `visitCount` and issue a `KS` token immediately without OTP.
