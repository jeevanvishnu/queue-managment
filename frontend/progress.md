# Frontend progress

## Done
1. API Client & Redux Store Foundation (`@reduxjs/toolkit`, `react-redux`, `apiClient.ts`, `lib/store/store.ts`, `lib/store/hooks.ts`, `lib/store/StoreProvider.tsx`, wired in `app/layout.tsx`)
2. Auth Slice & Session Guard (`lib/store/slices/authSlice.ts`, `lib/authRoutes.ts`, `components/AuthGuard.tsx`, `/login`, `AdminShell`, `StaffShell`, `GET /api/auth/me`)
3. WebSocket Real-Time Client (`lib/wsClient.ts`, `lib/store/slices/realtimeSlice.ts`, `components/RealtimeBridge.tsx`, `token:*`, `doctor:status_changed`, `role_permissions:updated`)
4. Admin Operations Dashboard (`lib/store/slices/dashboardSlice.ts`, `app/admin/page.tsx`, `StageSnapshotCard.tsx`, `BottlenecksCard.tsx`)
5. Roles & Permissions (`lib/store/slices/rolesSlice.ts`, `app/admin/roles/page.tsx`, `StaffModal.tsx`)
6. Staff & Users (`lib/store/slices/usersSlice.ts`, `app/admin/users/page.tsx`)
7. Doctors Management (`lib/store/slices/doctorsSlice.ts`, `app/admin/doctors/page.tsx`)
8. Receptionist Console (`lib/store/slices/receptionSlice.ts`, `app/reception/page.tsx`)
9. Vital Signs Station (`lib/store/slices/vitalsSlice.ts`, `app/vitals/page.tsx`)
10. Doctor Consultation Console (`lib/store/slices/doctorConsoleSlice.ts`, `app/doctor/page.tsx`)
11. Reception Token Creation & Nullable `patientMeta` (`createReceptionToken` via `POST /api/tokens/reception` in `lib/store/slices/receptionSlice.ts` and `app/reception/page.tsx`, `TokenItem.patientMeta: string | null` in `lib/types.ts`)
12. Doctor First & Last Name Split (`DoctorProfile.firstName` & `lastName` in `lib/types.ts`, `formatDoctorName` helper, `doctorsSlice.ts`, `DoctorModal.tsx`, `app/admin/doctors/page.tsx`, `app/doctor/page.tsx`, `app/reception/page.tsx`, `app/vitals/page.tsx`)

## Next
1. **Slice 1 — Admin Kiosk & TV Display Settings (`app/admin/kiosk/page.tsx`):** Remove mock device lists (`name`/`location` and `id`/`name`/`zone`); wire Self-Service Kiosk ON/OFF toggle + `kioskOfflineMessage` (`GET /api/admin/kiosk`, `PUT /api/admin/kiosk/config`) and TV Waiting-Room Display ON/OFF toggles (`tvDisplayEnabled`, `receptionTvEnabled`, `doctorTvEnabled`) + `tvOfflineMessage` (`GET /api/admin/tv`, `PUT /api/admin/tv/config`).
2. **Slice 2 — Admin Ads Management & Cloudinary Upload (`app/admin/kiosk/page.tsx`):** Replace local `URL.createObjectURL` and `mediaUrl` with Cloudinary upload (`POST /api/admin/ads/upload` returning `cloudinaryUrl` & `cloudinaryPublicId`), and wire `GET /api/admin/ads`, `POST /api/admin/ads`, `PATCH /api/admin/ads/:id` (Edit), `PATCH /api/admin/ads/:id/status` (Active/Inactive), and `DELETE /api/admin/ads/:id` with `title`, `mediaType`, `durationSec`, `displayTarget`, and `adText`.
3. **Slice 3 — Public Self-Service Kiosk Screen (`app/page.tsx`):** Wire `/` to `GET /api/display/kiosk` and `POST /api/display/kiosk/tokens`; render `kioskOfflineMessage` (never `404`) when `displayEnabled === false`, and play active `'all'`/`'kiosk'` Cloudinary ads.
4. **Slice 4 — Public TV Waiting-Room Screens (`app/reception-token/page.tsx`, `app/doctor-token/page.tsx`):** Wire `/reception-token` (`GET /api/display/tv/reception`) and `/doctor-token` (`GET /api/display/tv/doctor`); render `tvOfflineMessage` (never `404`) when `displayEnabled === false`, and display live queue rows with active Cloudinary ads.
5. **Slice 5 — Real-Time Display WebSocket Sync (`lib/wsClient.ts`, `realtimeSlice.ts`):** Handle `kiosk:config_updated`, `tv:config_updated`, and `ads:updated` WebSocket events so `/`, `/reception-token`, `/doctor-token`, and `/admin/kiosk` update live without page reload.

## Decisions made
- Added `params` query builder, `setUnauthorizedHandler` (401 hook), and `getApiErrorMessage` to `lib/apiClient.ts`.
- Created `makeStore()` in `lib/store/store.ts` with an initial `app` foundation slice (`wsConnected`) and wrapped `RootLayout` with `StoreProvider` alongside `ClinicProvider` so existing mock-backed pages stay functional until migrated.
- Implemented `authSlice` (`loginUser`, `fetchAuthMe`, `logoutUser`, `clearSession`) and `AuthGuard` enforcing role-based access (`Admin` can access `/admin/*` and station consoles; `Receptionist` -> `/reception`; `Vitals Nurse` -> `/vitals`; `Doctor` -> `/doctor`) with automatic `401` session clearing.
- Built `createClinicWsClient` (`lib/wsClient.ts`) with exponential backoff reconnects, `realtimeSlice` (`tokenVersion`, `doctorVersion`, `permissionsVersion` + `lastEvent`), and `RealtimeBridge` mounted in `AuthGuard` to connect only while authenticated.
- Wired `/admin` to `dashboardSlice` (`fetchSummary`, `fetchTokens`, `fetchBottlenecks`, `createToken`, `updateTokenStage`) with live WebSocket auto-refresh on `tokenVersion` and `doctorVersion` changes.
- Wired `/admin/roles` to `rolesSlice` (`fetchRoleSummary`, `fetchPermissions`, `togglePermission`, `createStaffFromRoles`), normalizing backend flat permission flags into `RolePermission.roles` and syncing on `realtime.permissionsVersion`.
- Wired `/admin/users` to `usersSlice` (`fetchUsers`, `createUser`, `updateUser`, `toggleUserStatus`) with debounced search, role/status query filters, and toast feedback.
- Wired `/admin/doctors` to `doctorsSlice` (`fetchDoctors`, `createDoctor`, `updateDoctor`, `deleteDoctor`), `usersSlice` (`Doctor` role users for linking), and WebSocket auto-refresh on `doctorVersion` / `tokenVersion` with `409` delete guard feedback.
- Wired `/reception` to `receptionSlice` (`fetchReceptionSummary`, `fetchReceptionQueue`, `fetchReceptionDoctors`, `createToken`, `createVitalToken`, `callToken`, `recallToken`, `holdToken`, `deleteToken`) with WebSocket auto-refresh on `tokenVersion`.
- Wired `/vitals` to `vitalsSlice` (`fetchVitalsSummary`, `fetchVitalsQueue`, `fetchVitalsDoctors`, `callVitalsToken`, `recallVitalsToken`, `holdVitalsToken`, `transferVitalsToken`) with WebSocket auto-refresh on `tokenVersion`.
- Wired `/doctor` to `doctorConsoleSlice` (`fetchConsoleDoctors`, `fetchDoctorConsole`, `callDoctorToken`, `recallDoctorToken`, `completeDoctorToken`) with WebSocket auto-refresh on `tokenVersion` and `doctorVersion`.
- Wired `createReceptionToken` (`POST /api/tokens/reception`) in `receptionSlice` and `/reception`, updated the reception modal/thermal slip stage copy to `Reception`, and aligned `TokenItem.patientMeta` as `string | null` in `lib/types.ts`.

## Known problems
- `GET /api/doctors` is `Admin`-only in the backend and returns `403` for `Receptionist` and `Vitals Nurse`; `/reception` and `/vitals` gracefully fall back when `403` is returned until a staff-accessible doctor list endpoint is exposed.
- `GET /api/auth/me` does not include `linkedDoctorId`, and `GET /api/doctors` returns `403` for `Doctor`; `/doctor` supports `?doctorId=` or manual Doctor ID entry when `doctors` is empty.
