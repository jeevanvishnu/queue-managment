# Frontend API Integration Plan

## 1. Backend Endpoints

All `/api/*` JSON responses wrap data as `{ success: true, data }` (except `POST /api/auth/logout`, which returns `{ success: true, message }`).

| Method | Path | Request Body / Query | Response (`data`) | Frontend Page |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | — | `{ status: "ok" }` | Health check (optional) |
| `POST` | `/api/auth/login` | `{ email, password }` | `{ user, permissions }` + `auth_token` cookie | `/login` |
| `POST` | `/api/auth/logout` | — | `{ success, message }` (clears cookie) | All shells |
| `GET` | `/api/auth/me` | — | `{ user, permissions }` | Auth guard / Store bootstrap |
| `GET` | `/api/dashboard/summary` | — | Today's KPIs + stage counts | `/admin` |
| `GET` | `/api/dashboard/tokens` | `?stage&visitType&assignedTo` | Live tokens w/ `waitMinutes` | `/admin` |
| `GET` | `/api/dashboard/bottlenecks` | — | Bottleneck rows by station/doctor | `/admin` |
| `GET` | `/api/roles/summary` | — | 4 roles w/ active login counts | `/admin/roles` |
| `GET` | `/api/roles/permissions` | — | Capability matrix per role | `/admin/roles` |
| `PATCH` | `/api/roles/permissions/:id` | `{ role, enabled }` | Updated permission record | `/admin/roles` |
| `GET` | `/api/users` | `?role&status&search` | Staff users (no `passwordHash`) | `/admin/users` |
| `POST` | `/api/users` | `{ name, email, phone?, password, role, assignedStation, status? }` | Created user | `/admin/users` |
| `PATCH` | `/api/users/:id` | Partial user + optional `password` | Updated user | `/admin/users` |
| `PATCH` | `/api/users/:id/status` | `{ status }` | Updated user | `/admin/users` |
| `GET` | `/api/doctors` | `?status&search` | `{ summary, doctors }` w/ `queueLoad` | `/admin/doctors` (see gaps) |
| `POST` | `/api/doctors` | `{ firstName, lastName, qualification, specialty, room, shiftHours, status?, linkedUserId? }` | Created doctor | `/admin/doctors` |
| `PATCH` | `/api/doctors/:id` | Partial doctor fields | Updated doctor | `/admin/doctors` |
| `DELETE` | `/api/doctors/:id` | — | Deleted doctor (`409` if active tokens) | `/admin/doctors` |
| `GET` | `/api/doctors/:id/console` | — | KPIs, active patient (`vitals`), FIFO queue | `/doctor` |
| `GET` | `/api/reception/summary` | — | `{ waitingAtReception, nowCalling, sentToVitalSigns }` | `/reception` |
| `GET` | `/api/reception/queue` | `?visitType` | FIFO queue + `appointmentWaitingCount` | `/reception` |
| `GET` | `/api/vitals/summary` | — | `{ waitingForVitals, inProgress, forwardedToDoctors }` | `/vitals` |
| `GET` | `/api/vitals/queue` | — | FIFO queue w/ `waitMinutes` | `/vitals` |
| `POST` | `/api/tokens` | `{ patientName, patientMeta?, visitType, assignedTo?, doctorId?, slotDate?, slotTime? }` | Created token | `/admin`, `/reception` |
| `POST` | `/api/tokens/reception` | `{ patientName, comments?, visitType? }` | Created token in `Reception` (Reception-only) | `/reception` |
| `POST` | `/api/tokens/vital` | `{ patientName, comments?, visitType?, doctorId? }` | Created token in `Vital Signs` | `/reception` |
| `PATCH` | `/api/tokens/:id/stage` | `{ stage, status?, assignedTo?, doctorId?, vitals?, consultationNotes? }` | Updated token | `/admin` |
| `PATCH` | `/api/tokens/:id/call` | `{ assignedTo? }` | Called (`In Progress`) token | `/reception`, `/vitals`, `/doctor` |
| `POST` | `/api/tokens/:id/recall` | — | Recalled token (WS broadcast) | `/reception`, `/vitals`, `/doctor` |
| `PATCH` | `/api/tokens/:id/hold` | — | `On Hold` token | `/reception`, `/vitals` |
| `PATCH` | `/api/tokens/:id/transfer` | `{ doctorId, vitals? }` | Token moved to `Consultation` | `/vitals` |
| `PATCH` | `/api/tokens/:id/complete` | `{ consultationNotes? }` | `Completed` token | `/doctor` |
| `DELETE` | `/api/tokens/:id` | — | Deleted token | `/reception` |
| `GET` | `/api/admin/kiosk` | — | Kiosk display settings | `/admin/kiosk` |
| `PUT` | `/api/admin/kiosk/config` | `{ kioskDisplayEnabled?, kioskOfflineMessage? }` | Updated kiosk settings (`kiosk:config_updated` WS) | `/admin/kiosk` |
| `GET` | `/api/admin/tv` | — | TV waiting-room display settings | `/admin/kiosk` |
| `PUT` | `/api/admin/tv/config` | `{ tvDisplayEnabled?, receptionTvEnabled?, doctorTvEnabled?, tvOfflineMessage?, layoutMode?, showRoomNumber?, showDoctorName?, showWaitEstimate?, tickerEnabled?, tickerText?, chimeEnabled?, voiceCalloutEnabled?, refreshSeconds? }` | Updated TV settings (`tv:config_updated` WS) | `/admin/kiosk` |
| `GET` | `/api/admin/ads` | `?displayTarget&active` | List of advertisements | `/admin/kiosk` |
| `POST` | `/api/admin/ads/upload` | Raw `image/*` \| `video/*` or `{ dataUrl?, base64?, mimeType? }` | `{ cloudinaryUrl, cloudinaryPublicId, mediaType }` | `/admin/kiosk` |
| `POST` | `/api/admin/ads` | `{ title, mediaType, cloudinaryPublicId, cloudinaryUrl, durationSec?, displayTarget?, adText?, active?, sortOrder? }` | Created advertisement (`ads:updated` WS) | `/admin/kiosk` |
| `PATCH` | `/api/admin/ads/:id` | Partial ad fields (`sortOrder`, etc.) | Updated advertisement (`ads:updated` WS) | `/admin/kiosk` |
| `PATCH` | `/api/admin/ads/:id/status` | `{ active? }` | Updated ad status (`ads:updated` WS) | `/admin/kiosk` |
| `DELETE` | `/api/admin/ads/:id` | — | Deleted ad + Cloudinary cleanup (`ads:updated` WS) | `/admin/kiosk` |
| `GET` | `/api/display/kiosk` | — | `{ displayEnabled, offlineMessage, config, ads }` (always `200`) | `/` |
| `POST` | `/api/display/kiosk/tokens` | `{ patientName, mobile?, visitType? }` | `{ requiresOtp: true, otp, expiresInSeconds }` (`200`) or `{ requiresOtp: false, token }` (`201`); `403` if disabled | `/` |
| `POST` | `/api/display/kiosk/tokens/verify-otp` | `{ patientName, mobile, visitType?, otp }` | `{ requiresOtp: false, token }` (`201`) | `/` |
| `GET` | `/api/display/tv/reception` | — | `{ displayEnabled, offlineMessage, config, rows, ads }` (always `200`) | `/reception-token` |
| `GET` | `/api/display/tv/doctor` | — | `{ displayEnabled, offlineMessage, config, rows, ads }` (always `200`) | `/doctor-token` |
| `GET` | `/api/admin/patients` | `?search` | `{ totalCount, patients }` | `/admin/patients` |
| `PATCH` | `/api/admin/patients/:id` | `{ patientName?, phone?, visitCount? }` | Updated patient (`409` on duplicate) | `/admin/patients` |
| `DELETE` | `/api/admin/patients/:id` | — | Deleted patient (`patients:updated` WS) | `/admin/patients` |

## 2. Frontend Slices (Build Order)

Per `frontend/AGENTS.md`, all async API calls must go through Redux + Redux Thunk (no direct API calls inside components).

1. **API Client & Redux Store Foundation**: Install `@reduxjs/toolkit` and `react-redux`; extend `frontend/lib/apiClient.ts` (query builder, 401 handling, typed helpers); configure `store.ts` with typed hooks to replace `ClinicProvider` mock state.
2. **Auth Slice & Session Guard (`/login` + Shells)**: Implement `authSlice` (`login`, `logout`, `fetchAuthMe` thunks); wire `/login` to `POST /api/auth/login`; hydrate session via `GET /api/auth/me`; wire logout in `AdminShell` and `StaffShell`; enforce role-based route protection.
3. **WebSocket Real-Time Client**: Connect to backend WS server and dispatch Redux updates/refetches on `token:*`, `doctor:status_changed`, `role_permissions:updated`, `kiosk:config_updated`, `tv:config_updated`, `ads:updated`, and `patients:updated` events.
4. **Admin Operations Dashboard (`/admin`)**: Implement `dashboardSlice` (`fetchSummary`, `fetchTokens`, `fetchBottlenecks`, `createToken`, `updateTokenStage`) for KPIs, stage snapshot, bottlenecks, and live tokens.
5. **Roles & Permissions (`/admin/roles`)**: Implement `rolesSlice` (`fetchRoleSummary`, `fetchPermissions`, `togglePermission`) with locked `Admin` row.
6. **Staff & Users (`/admin/users`)**: Implement `usersSlice` (`fetchUsers`, `createUser`, `updateUser`, `toggleUserStatus`) for filters, `StaffModal`, and status toggles.
7. **Doctors Management (`/admin/doctors`)**: Implement `doctorsSlice` (`fetchDoctors`, `createDoctor`, `updateDoctor`, `deleteDoctor`) for summary KPIs, `DoctorModal`, and `409` delete guard.
8. **Receptionist Console (`/reception`)**: Implement `receptionSlice` (`fetchReceptionSummary`, `fetchReceptionQueue`, `createToken`, `createReceptionToken`, `createVitalToken`, `callToken`, `recallToken`, `holdToken`, `deleteToken`).
9. **Vital Signs Station (`/vitals`)**: Implement `vitalsSlice` (`fetchVitalsSummary`, `fetchVitalsQueue`, `callToken`, `recallToken`, `holdToken`, `transferToken`).
10. **Doctor Consultation Console (`/doctor`)**: Implement `doctorConsoleSlice` (`fetchDoctorConsole`, `callToken`, `recallToken`, `completeToken`).
11. **Admin Kiosk, TV & Ads Management (`/admin/kiosk`)**: Implement `kioskAdminSlice` (`fetchKioskConfig`, `updateKioskConfig`, `fetchTvConfig`, `updateTvConfig`, `fetchAds`, `uploadAdMedia`, `createAd`, `updateAd`, `toggleAdStatus`, `deleteAd`) wired to `/api/admin/kiosk/*`, `/api/admin/tv/*`, and `/api/admin/ads/*`.
12. **Public Self-Service Kiosk (`/`)**: Implement `kioskDisplaySlice` (`fetchKioskDisplay`, `issueKioskToken`, `verifyKioskOtp`) wired to `GET /api/display/kiosk`, `POST /api/display/kiosk/tokens`, and `POST /api/display/kiosk/tokens/verify-otp`, rendering `offlineMessage` when `displayEnabled === false`, handling returning-patient OTP bypass vs. 4-digit OTP verification (with `sonner` test OTP toast), and refreshing on `kiosk:config_updated` / `ads:updated` WS events.
13. **Public TV Waiting-Room Displays (`/reception-token`, `/doctor-token`)**: Implement `tvDisplaySlice` (`fetchReceptionTvDisplay`, `fetchDoctorTvDisplay`) wired to `GET /api/display/tv/reception` and `GET /api/display/tv/doctor`, rendering `offlineMessage` when `displayEnabled === false` and refreshing on `tv:config_updated`, `ads:updated`, and `token:*` WS events.
14. **Admin Patient Details Management (`/admin/patients`)**: Implement `patientsSlice` (`fetchPatients`, `updatePatient`, `deletePatient`) wired to `GET /api/admin/patients`, `PATCH /api/admin/patients/:id`, and `DELETE /api/admin/patients/:id`, with `sonner` toast feedback and real-time refresh on `patients:updated` WS events.

## 3. CORS & Cookie Notes

- Backend `cors()` allows `process.env.FRONTEND_URL ?? "http://localhost:3000"` with `credentials: true`.
- WebSocket upgrade (`backend/src/config/websocket.ts`) also validates `req.origin === (FRONTEND_URL ?? "http://localhost:3000")` and rejects mismatches with `403`.
- Auth cookie `auth_token` is `httpOnly: true`, `sameSite: "lax"`, `secure: process.env.NODE_ENV === "production"`, `maxAge: 24h`.
- Frontend `fetch` uses `credentials: "include"` (already in `frontend/lib/apiClient.ts`). Use matching hostnames (`localhost` vs `127.0.0.1`) between `FRONTEND_URL` and `NEXT_PUBLIC_API_URL` so cookies and CORS/WS origin checks succeed.

## 4. Spec vs. Code Discrepancies & Integration Gaps

- **`role_permissions` middleware unused**: `spec.md` §3.1 states routes check `role_permissions`; `requirePermission()` exists in `authMiddleware.ts` but is never mounted. `/api/tokens/*` only checks `authenticate` (no role check), while other routes use `requireRole(...)` only.
- **`GET /api/doctors` is `Admin`-only**: `/reception` (`POST /api/tokens`, `POST /api/tokens/vital`) and `/vitals` (`PATCH /api/tokens/:id/transfer`) need doctor lists/IDs, but `GET /api/doctors` returns `403` for `Receptionist` and `Vitals Nurse`.
- **Missing `doctorId` on `/api/auth/me`**: `/doctor` requires `doctors.id` for `GET /api/doctors/:id/console`, but `GET /api/auth/me` only returns the `users` record without resolving the linked doctor ID.
- **`GET /health`**: Implemented in `backend/src/app.ts` though omitted from `spec.md`.
