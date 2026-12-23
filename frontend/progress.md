# Frontend progress

## Done
1. API Client & Redux Store Foundation (`@reduxjs/toolkit`, `react-redux`, `apiClient.ts`, `lib/store/store.ts`, `lib/store/hooks.ts`, `lib/store/StoreProvider.tsx`, wired in `app/layout.tsx`)
2. Auth Slice & Session Guard (`lib/store/slices/authSlice.ts`, `lib/authRoutes.ts`, `components/AuthGuard.tsx`, `/login`, `AdminShell`, `StaffShell`, `GET /api/auth/me`)
3. WebSocket Real-Time Client (`lib/wsClient.ts`, `lib/store/slices/realtimeSlice.ts`, `components/RealtimeBridge.tsx`, `token:*`, `doctor:status_changed`, `role_permissions:updated`)

## Next
4. Admin Operations Dashboard (`/admin`)
5. Roles & Permissions (`/admin/roles`)
6. Staff & Users (`/admin/users`)
7. Doctors Management (`/admin/doctors`)
8. Receptionist Console (`/reception`)
9. Vital Signs Station (`/vitals`)
10. Doctor Consultation Console (`/doctor`)

## Decisions made
- Added `params` query builder, `setUnauthorizedHandler` (401 hook), and `getApiErrorMessage` to `lib/apiClient.ts`.
- Created `makeStore()` in `lib/store/store.ts` with an initial `app` foundation slice (`wsConnected`) and wrapped `RootLayout` with `StoreProvider` alongside `ClinicProvider` so existing mock-backed pages stay functional until migrated.
- Implemented `authSlice` (`loginUser`, `fetchAuthMe`, `logoutUser`, `clearSession`) and `AuthGuard` enforcing role-based access (`Admin` can access `/admin/*` and station consoles; `Receptionist` -> `/reception`; `Vitals Nurse` -> `/vitals`; `Doctor` -> `/doctor`) with automatic `401` session clearing.
- Built `createClinicWsClient` (`lib/wsClient.ts`) with exponential backoff reconnects, `realtimeSlice` (`tokenVersion`, `doctorVersion`, `permissionsVersion` + `lastEvent`), and `RealtimeBridge` mounted in `AuthGuard` to connect only while authenticated.

## Known problems
