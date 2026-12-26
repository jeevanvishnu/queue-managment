# Backend Progress

## Done

1. Core config: Neon Postgres + Drizzle connection, logger, Swagger setup, error middleware
2. Drizzle models (`users`, `doctors`, `tokens`, `role_permissions`)
3. Auth & RBAC middleware (`POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`)
4. WebSocket server attachment in `src/server.ts` & event broadcaster
5. Role Management (`GET /api/roles/summary`, `GET /api/roles/permissions`, `PATCH /api/roles/permissions/:id`)
6. Staff & Users Management (`GET /api/users`, `POST /api/users`, `PATCH /api/users/:id`, `PATCH /api/users/:id/status` + Doctor Sync)
7. Doctors Management (`GET /api/doctors`, `POST /api/doctors`, `PATCH /api/doctors/:id`, `DELETE /api/doctors/:id`)
8. Token Operations (`POST /api/tokens`, `PATCH /api/tokens/:id/stage` + WebSocket broadcasts)
9. Admin Dashboard Summary & Live Tokens (`GET /api/dashboard/summary`, `GET /api/dashboard/tokens`)
10. Admin Dashboard Bottlenecks (`GET /api/dashboard/bottlenecks`) & Swagger/validation verification
11. Shared Operational Token Actions (`PATCH /api/tokens/:id/call`, `POST /api/tokens/:id/recall`, `PATCH /api/tokens/:id/hold`, `DELETE /api/tokens/:id` + WebSocket events)
12. Receptionist Console (`GET /api/reception/summary`, `GET /api/reception/queue` FIFO, `POST /api/tokens/vital` + WebSocket broadcast)
13. Vital Signs Station Queue & Summary (`GET /api/vitals/summary`, `GET /api/vitals/queue` FIFO)
14. Vital Signs Transfer to Doctor (`PATCH /api/tokens/:id/transfer` with optional `vitals` & WebSocket broadcast)
15. Doctor Consultation Console (`GET /api/doctors/:id/console` FIFO queue & active patient, `call` -> `In Consultation` doctor status sync)
16. Doctor Consultation Completion (`PATCH /api/tokens/:id/complete` with `consultationNotes`, doctor status `Available`, WebSocket broadcast & Swagger verification)
17. Reception Token Creation & Nullable `patientMeta` (`tokens.patientMeta` nullable default `null`, `POST /api/tokens/reception` + WebSocket broadcast & Swagger docs)
18. UAE Working Hours, Daily Reset & Unique Token Prefixes (`CR01`, doctor `JV01`/`JAV01` with collision expansion, `VT01`, 6:30 AM – 11:00 PM `Asia/Dubai` enforcement, 6:30 AM daily reset, and per-day `(tokenNumber, tokenDate)` uniqueness)
19. Admin Kiosk & TV Display Settings (`display_settings` singleton schema pushed via Drizzle, `GET /api/admin/kiosk`, `PUT /api/admin/kiosk/config`, `GET /api/admin/tv`, `PUT /api/admin/tv/config`, Zod validation, Swagger docs, and `kiosk:config_updated` / `tv:config_updated` WebSocket broadcasts)
20. Admin Ads Management & Cloudinary Upload (`ads` schema pushed via Drizzle, zero-dependency Cloudinary REST upload/destroy in `src/config/cloudinary.ts`, `GET /api/admin/ads`, `POST /api/admin/ads/upload`, `POST /api/admin/ads`, `PATCH /api/admin/ads/:id`, `PATCH /api/admin/ads/:id/status`, `DELETE /api/admin/ads/:id`, and `ads:updated` WebSocket broadcast)
21. Public Self-Service Kiosk Display (`GET /api/display/kiosk` always returning `200` with `displayEnabled`, `offlineMessage`, `config`, and active `'all'`/`'kiosk'` ads; `POST /api/display/kiosk/tokens` reusing `createNewReceptionToken` with `kioskDisplayEnabled` and visit-type guards)
22. Public TV Waiting-Room Displays (`GET /api/display/tv/reception` and `GET /api/display/tv/doctor` always returning `200` with `displayEnabled`, `offlineMessage`, `config`, active queue rows, and active `'all'`/`'reception'`/`'doctor'` ads)
23. Kiosk Token Prefix (`KS`) & Patient / OTP Schema (`patients`, `patient_otps`, `tokens.patientId` FK, Drizzle push, `KS` reserved prefix in `doctorService`, `createNewKioskToken` using `KS01`... in `tokenService`)
24. Public Kiosk OTP Verification & Returning-Patient Flow (abstracted OTP sender ready for Twilio, unique 4-digit OTP generation in `POST /api/display/kiosk/tokens`, `POST /api/display/kiosk/tokens/verify-otp`, returning verified `(patientName, mobile)` bypasses OTP & increments `visitCount`, `token:created` + `patients:updated` WebSocket broadcasts, Swagger docs)
25. Admin Patient Details Management (`GET /api/admin/patients` with search & `visitCount`, `PATCH /api/admin/patients/:id`, `DELETE /api/admin/patients/:id`, Admin RBAC protection, `patients:updated` WebSocket broadcast, Swagger docs)
26. Ads Screen Text Refactor & Bottom Text CRUD (removed `adText` from `ads` table and ad endpoints; added `ad_bottom_texts` table with `displayTarget` screen filtering, Admin CRUD `/api/admin/ads/bottom-texts` with `ads:updated` WebSocket broadcasts, and `bottomTexts` in public display endpoints)

## In progress

## Next

## Decisions made

- Used `@neondatabase/serverless` with `drizzle-orm/neon-http` (`drizzle({ client })`) for Neon Postgres.
- Used `winston` in `src/config/logger.ts` with a `morganStream` adapter so both app and HTTP logs flow through `logger` without `console.log`.
- Switched `package.json` `dev` script from `ts-node` to `tsx` because `ts-node` 10.9.2 fails with `TypeScript 7.1.2` (`ts.sys` undefined).
- Listed `src/app.ts` and `src/server.ts` under `"files"` in `tsconfig.json` so `tsc` emits them even when OneDrive marks them as `ReparsePoint`.
- Used `jsonwebtoken` with an HTTP-only `auth_token` cookie for auth and added `authenticate`, `requireRole`, and `requirePermission` RBAC middlewares.
- Attached `websocket`'s `server` to an explicit `http.Server` in `src/server.ts` and added a typed `broadcastEvent` helper in `src/config/websocket.ts` (installed `@types/websocket` in `devDependencies` for strict TypeScript).
- Protected `/api/roles/*` with `authenticate` and `requireRole("Admin")`, enforced `Admin` permission immutability (`400`), and broadcast `role_permissions:updated` over WebSocket on updates.
- Implemented Staff & Users Management (`/api/users/*`, `Admin`-only, `bcrypt` hashing, never returning `passwordHash`) with automatic Doctor Sync (`doctors` auto-create/update/Offline-Available toggle + `doctor:status_changed` WebSocket broadcast).
- Implemented Doctors Management (`/api/doctors/*`, `Admin`-only) with live `queueLoad` from active `Consultation` tokens, `doctor:status_changed` WebSocket broadcast on status updates, and `409` delete protection when active tokens exist.
- Implemented Token Operations (`POST /api/tokens`, `PATCH /api/tokens/:id/stage`) with sequential `W-XXX`/`A-XXX` token numbering and WebSocket broadcasts (`token:created`, `token:stage_changed`, `token:status_changed`).
- Implemented Admin Dashboard Summary & Live Tokens (`GET /api/dashboard/summary`, `GET /api/dashboard/tokens`, `Admin`-only) with today vs. yesterday delta, visit-type shares, pending SLA status, stage counts, and computed `waitMinutes`.
- Implemented Admin Dashboard Bottlenecks (`GET /api/dashboard/bottlenecks`, `Admin`-only) computing `waitingCount`, `avgWaitMinutes`, `oldestPendingToken`, and `loadPct` (station capacity 10, doctor capacity 6) sorted by `waitingCount` descending.
- Implemented Shared Operational Token Actions (`PATCH /api/tokens/:id/call`, `POST /api/tokens/:id/recall`, `PATCH /api/tokens/:id/hold`, `DELETE /api/tokens/:id`) with single-active-call state reset, `Consultation` doctor status sync (`In Consultation` + `doctor:status_changed`), and WebSocket broadcasts (`token:called`, `token:recalled`, `token:held`, `token:deleted`, `token:status_changed`).
- Implemented Receptionist Console (`GET /api/reception/summary`, `GET /api/reception/queue` ordered FIFO `stageUpdatedAt ASC, issuedAt ASC`, protected for `Admin` and `Receptionist`) and `POST /api/tokens/vital` (creates token directly in `Vital Signs` stage and broadcasts `token:created`).
- Implemented Vital Signs Station Queue & Summary (`GET /api/vitals/summary`, `GET /api/vitals/queue` ordered FIFO `stageUpdatedAt ASC, issuedAt ASC` with `waitMinutes`, protected for `Admin` and `Vitals Nurse`).
- Implemented Vital Signs Transfer to Doctor (`PATCH /api/tokens/:id/transfer`) validating `doctorId` (`404` if missing), saving optional `vitals`, setting `stage = 'Consultation'`, `status = 'Waiting'`, `assignedTo = doctor.name`, updating `stageUpdatedAt`, and broadcasting `token:stage_changed` (and `token:status_changed` when changed).
- Implemented Doctor Consultation Console (`GET /api/doctors/:id/console`, accessible to `Admin` and `Doctor`) returning KPIs (`myWaitingQueue`, `currentPatientToken`, `completedToday`), active `In Progress` patient token with `vitals`, and FIFO waiting queue (`stageUpdatedAt ASC, issuedAt ASC`) with `waitMinutes`, paired with `call` -> `In Consultation` doctor status sync.
- Implemented Doctor Consultation Completion (`PATCH /api/tokens/:id/complete`) saving optional `consultationNotes`, setting `stage = 'Completed'`, `status = 'Completed'`, and `completedAt`, resetting the assigned doctor's status to `Available` (`doctor:status_changed`), and broadcasting `token:completed`, `token:stage_changed`, and `token:status_changed` over WebSocket.
- Made `tokens.patientMeta` nullable (default `null`) in `src/models/tokenModel.ts` and added `POST /api/tokens/reception` (`Admin` / `Receptionist`, mandatory `patientName`, optional `comments` stored in `patientMeta`, `token:created` WebSocket broadcast, and Swagger docs). Also added `src/types/express.d.ts` to `"files"` in `tsconfig.json` for OneDrive `ReparsePoint` compatibility.
- Added `src/config/uaeTime.ts` for `Asia/Dubai` working hours (`06:30`–`23:00`) validation and `06:30` daily operational day bounds (`tokenDate`), added unique `doctors.tokenPrefix` with first-name expansion on initials collisions (e.g. `JV` -> `JAV`), added `tokens.tokenDate` with a composite unique index `(tokenNumber, tokenDate)`, and updated token generation (`CR01`, `<DoctorPrefix>01`, `VT01`) to compute `max + 1` sequences with conflict retries.
- Implemented Slice 1 Admin Kiosk & TV Display Settings (`display_settings` singleton table in `src/models/displaySettingsModel.ts`, `displaySettingsRepository.ts`, `displaySettingsService.ts`, `displaySettingsController.ts`, `adminKioskRoutes.ts`, `adminTvRoutes.ts`) protected by `authenticate` + `requireRole("Admin")` with `kioskDisplayEnabled`, `kioskOfflineMessage`, `tvDisplayEnabled`, `receptionTvEnabled`, `doctorTvEnabled`, `tvOfflineMessage`, and real-time `kiosk:config_updated` / `tv:config_updated` WebSocket events.
- Implemented Slice 2 Admin Ads Management & Cloudinary Upload (`ads` table in `src/models/adModel.ts`, zero-dependency signed Cloudinary REST client in `src/config/cloudinary.ts` using `crypto` + `fetch` + `FormData`, `adRepository.ts`, `adService.ts`, `adController.ts`, `adminAdRoutes.ts`) protected by `authenticate` + `requireRole("Admin")`, supporting raw binary and base64 `image/*` / `video/*` uploads (`25 MB` limit), edit/delete Cloudinary asset cleanup, and `ads:updated` WebSocket broadcasts.
- Implemented Slice 3 Public Self-Service Kiosk Display (`findActiveAdsForTargets` in `adRepository.ts`, `displayService.ts`, `displayController.ts`, `displayRoutes.ts` mounted at `/api/display`) with `GET /api/display/kiosk` (always `200`) and `POST /api/display/kiosk/tokens` (enforcing `kioskDisplayEnabled`, `enableWalkIn`, `enableAppointment`, and UAE working hours).
- Implemented Slice 4 Public TV Waiting-Room Displays (`displayRepository.ts` querying active Reception and Doctor Consultation rows with `In Progress` first then FIFO, `getPublicReceptionTvDisplay` and `getPublicDoctorTvDisplay` in `displayService.ts`, handlers in `displayController.ts`, and `GET /api/display/tv/reception` + `GET /api/display/tv/doctor` in `displayRoutes.ts`).
- Fixed `POST /api/admin/ads/upload` `500 PayloadTooLargeError` by bypassing the global `100kb` `express.json()` middleware in `src/app.ts` for `/api/admin/ads/upload` (allowing its route-level `25mb` raw / `35mb` JSON parsers to run) and mapping `entity.too.large` (`413`) and `entity.parse.failed` (`400`) in `src/middlewares/errorMiddleware.ts`.
- Implemented Phase 3 Kiosk OTP & Patient Visit Tracking (Slices 23–25): added `patients` and `patient_otps` tables plus nullable `tokens.patientId` FK, reserved `KS` and added `createNewKioskToken` (`KS01`, ...) in `src/service/tokenService.ts`, abstracted OTP dispatch in `src/service/otpService.ts` (returning the 4-digit `otp` in testing mode while ready for Twilio SMS), added `POST /api/display/kiosk/tokens/verify-otp` + returning-patient OTP bypass & `visitCount` increment in `src/service/displayService.ts`, and added Admin-only `/api/admin/patients` CRUD endpoints in `src/routes/adminPatientRoutes.ts` with `patients:updated` WebSocket broadcasts.
- Fixed Vital Signs token transfer bug (`transferTokenToDoctor` in `src/service/tokenService.ts`): blocked transferring tokens (`400`) when the target doctor's status is `On Break` or `Offline`, and updated Swagger docs in `src/routes/tokenRoutes.ts`.
- Refactored Ads Management screen text: removed `adText` from `ads` and added `ad_bottom_texts` with Admin CRUD (`/api/admin/ads/bottom-texts`) and `displayTarget`-filtered `bottomTexts` on `/api/display/kiosk`, `/api/display/tv/reception`, and `/api/display/tv/doctor`.

## Known problems
