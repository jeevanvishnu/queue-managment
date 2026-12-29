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
13. Admin Kiosk, TV & Ads Management (`lib/store/slices/kioskAdminSlice.ts`, `app/admin/kiosk/page.tsx`, `apiPut`/`apiUploadBinary` in `lib/apiClient.ts`, `kiosk:config_updated`/`tv:config_updated`/`ads:updated` WS sync in `lib/wsClient.ts` & `realtimeSlice.ts`, `sonner` `<Toaster />` in `app/layout.tsx`)
14. Public Self-Service Kiosk (`lib/store/slices/kioskDisplaySlice.ts`, `app/page.tsx`, `components/display/PublicAdCarousel.tsx`, `GET /api/display/kiosk`, `POST /api/display/kiosk/tokens`, offline message state, and `kiosk:config_updated` / `ads:updated` WS sync)
15. Public TV Waiting-Room Displays (`lib/store/slices/tvDisplaySlice.ts`, `app/reception-token/page.tsx`, `app/doctor-token/page.tsx`, `GET /api/display/tv/reception`, `GET /api/display/tv/doctor`, offline message state, polling + `tv:config_updated` / `ads:updated` / `token:*` WS sync)
16. Kiosk OTP Verification Flow (`lib/types.ts`, `lib/store/slices/kioskDisplaySlice.ts`, `app/page.tsx`, `POST /api/display/kiosk/tokens` `requiresOtp` handling, `POST /api/display/kiosk/tokens/verify-otp`, and `sonner` test OTP toast)
17. Admin Patient Details Management (`lib/store/slices/patientsSlice.ts`, `app/admin/patients/page.tsx`, `GET/PATCH/DELETE /api/admin/patients*`, `patients:updated` WS sync in `lib/wsClient.ts` & `lib/store/slices/realtimeSlice.ts`, `sonner` toast feedback)
18. Dynamic Role-Permission Navigation & Sidebar (`EffectivePermission` in `lib/types.ts` & `authSlice.ts`, `lib/authRoutes.ts`, `components/AuthGuard.tsx`, `components/PortalSidebarShell.tsx`, `components/AdminShell.tsx`, `components/StaffShell.tsx`, and `requirePermission("perm-1".."perm-6")` across backend routes)
19. Doctor Console Own-Status Selector (`updateDoctorConsoleStatus` thunk in `lib/store/slices/doctorConsoleSlice.ts`, permission-gated `My Status` selector & `StatusPill` in `app/doctor/page.tsx` using `perm-7` / `perm-5` with `sonner` `toast.promise`)
20. Today-Only Operational Queues & Dashboard Period Filter (`Today` / `Weekly` / `Monthly` filter on `app/admin/page.tsx` & `lib/store/slices/dashboardSlice.ts`, backed by `period` query param on `/api/dashboard/*` and `tokenDate` today-only filtering on `/reception`, `/vitals`, `/doctor`, and `/reception-token` / `/doctor-token`)
21. TV Display Spoken Token Announcements (`components/display/useTokenCallNotification.ts`, `app/reception-token/page.tsx`, `app/doctor-token/page.tsx` — Web Speech API `speechSynthesis` callout after chime when Reception, Vitals, or Doctor calls/recalls a token)
22. Unified Reception Create Token Modal (`app/reception/page.tsx` — replaced `+ Reception Token` and `+ Doctor Token` buttons with a single `+ Create Token` button and unified modal with `RECEPTION`, `VITAL`, and dynamic doctor selection buttons plus printable thermal slip)

## Next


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
- Implemented Admin Kiosk, TV & Ads Management (`/admin/kiosk`) via `kioskAdminSlice` (`GET/PUT /api/admin/kiosk*`, `GET/PUT /api/admin/tv*`, `GET/POST/PATCH/DELETE /api/admin/ads*`), added `apiPut` and `apiUploadBinary` (raw binary `image/*`/`video/*` upload to `/api/admin/ads/upload` for Cloudinary) in `lib/apiClient.ts`, added `kiosk:config_updated` / `tv:config_updated` / `ads:updated` tracking in `wsClient.ts` & `realtimeSlice.ts`, and mounted `sonner` `<Toaster />` in `app/layout.tsx` for action feedback.
- Implemented Public Self-Service Kiosk (`/`) via `kioskDisplaySlice` (`GET /api/display/kiosk`, `POST /api/display/kiosk/tokens`) and Public TV Waiting-Room Displays (`/reception-token` and `/doctor-token`) via `tvDisplaySlice` (`GET /api/display/tv/reception`, `GET /api/display/tv/doctor`), sharing `components/display/PublicAdCarousel.tsx` for image/video ad rotation, rendering `offlineMessage` when `displayEnabled === false`, and subscribing to `createClinicWsClient` for real-time config/ad/token updates.
- Implemented Kiosk OTP Verification Flow (`/`) in `kioskDisplaySlice` (`issuePublicKioskToken`, `verifyPublicKioskOtp`, `pendingOtp` state) and `app/page.tsx`: returning verified `(patientName, mobile)` entries or omitted-mobile requests receive a token immediately, while first-time `(patientName, mobile)` entries show the 4-digit OTP verification step (with Resend/Back) and surface the backend test `otp` via `sonner` `toast.promise`.
- Implemented Admin Patient Details Management (`/admin/patients`) via `patientsSlice` (`fetchPatients`, `updatePatient`, `deletePatient`), registered in `store.ts`, added `patients:updated` tracking in `wsClient.ts` & `realtimeSlice.ts`, and replaced `INITIAL_PATIENTS` mock state in `app/admin/patients/page.tsx` with debounced search, WebSocket auto-refresh, and `sonner` toast feedback.
- Updated `/vitals` (`app/vitals/page.tsx`) to refresh doctors on `realtime.doctorVersion` and modal open, disable `On Break` / `Offline` doctors in the Transfer dropdown, and avoid pre-selecting unavailable doctors.
- Unified `AdminShell` and `StaffShell` onto `components/PortalSidebarShell.tsx` with a permission-filtered left sidebar (`perm-1`..`perm-6` via `isRouteAllowedForRole`), aligned `EffectivePermission` in `authSlice.ts` with `/api/auth/me` & WebSocket `role_permissions:updated`, and switched backend route guards to `requirePermission`.
- Added `updateDoctorConsoleStatus` (`PATCH /api/doctors/:id`) to `lib/store/slices/doctorConsoleSlice.ts` and a permission-gated `My Status` selector + `StatusPill` to `app/doctor/page.tsx` (visible when `perm-5` is enabled or `perm-7` is enabled for the doctor's own `linkedDoctorId`).
- Scoped operational station queues (`/reception`, `/vitals`, `/doctor`) and TV waiting-room displays (`/reception-token`, `/doctor-token`) strictly to today's UAE operational `tokenDate`, and added `Today` (default), `Weekly` (last 7 operational days), and `Monthly` (last 30 operational days) period filtering on `/admin`.

## Known problems
- `GET /api/doctors` is `Admin`-only in the backend and returns `403` for `Receptionist` and `Vitals Nurse`; `/reception` and `/vitals` gracefully fall back when `403` is returned until a staff-accessible doctor list endpoint is exposed.
- `GET /api/auth/me` does not include `linkedDoctorId`, and `GET /api/doctors` returns `403` for `Doctor`; `/doctor` supports `?doctorId=` or manual Doctor ID entry when `doctors` is empty.
