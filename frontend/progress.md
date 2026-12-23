# Frontend progress

## Done
1. API Client & Redux Store Foundation (`@reduxjs/toolkit`, `react-redux`, `apiClient.ts`, `lib/store/store.ts`, `lib/store/hooks.ts`, `lib/store/StoreProvider.tsx`, wired in `app/layout.tsx`)
2. Auth Slice & Session Guard (`lib/store/slices/authSlice.ts`, `lib/authRoutes.ts`, `components/AuthGuard.tsx`, `/login`, `AdminShell`, `StaffShell`, `GET /api/auth/me`)
3. WebSocket Real-Time Client (`lib/wsClient.ts`, `lib/store/slices/realtimeSlice.ts`, `components/RealtimeBridge.tsx`, `token:*`, `doctor:status_changed`, `role_permissions:updated`)
4. Admin Operations Dashboard (`lib/store/slices/dashboardSlice.ts`, `app/admin/page.tsx`, `StageSnapshotCard.tsx`, `BottlenecksCard.tsx`)
5. Roles & Permissions (`lib/store/slices/rolesSlice.ts`, `app/admin/roles/page.tsx`, `StaffModal.tsx`)
6. Staff & Users (`lib/store/slices/usersSlice.ts`, `app/admin/users/page.tsx`)

## Next
7. Doctors Management (`/admin/doctors`)
8. Receptionist Console (`/reception`)
9. Vital Signs Station (`/vitals`)
10. Doctor Consultation Console (`/doctor`)

## Decisions made
- Added `params` query builder, `setUnauthorizedHandler` (401 hook), and `getApiErrorMessage` to `lib/apiClient.ts`.
- Created `makeStore()` in `lib/store/store.ts` with an initial `app` foundation slice (`wsConnected`) and wrapped `RootLayout` with `StoreProvider` alongside `ClinicProvider` so existing mock-backed pages stay functional until migrated.
- Implemented `authSlice` (`loginUser`, `fetchAuthMe`, `logoutUser`, `clearSession`) and `AuthGuard` enforcing role-based access (`Admin` can access `/admin/*` and station consoles; `Receptionist` -> `/reception`; `Vitals Nurse` -> `/vitals`; `Doctor` -> `/doctor`) with automatic `401` session clearing.
- Built `createClinicWsClient` (`lib/wsClient.ts`) with exponential backoff reconnects, `realtimeSlice` (`tokenVersion`, `doctorVersion`, `permissionsVersion` + `lastEvent`), and `RealtimeBridge` mounted in `AuthGuard` to connect only while authenticated.
- Wired `/admin` to `dashboardSlice` (`fetchSummary`, `fetchTokens`, `fetchBottlenecks`, `createToken`, `updateTokenStage`) with live WebSocket auto-refresh on `tokenVersion` and `doctorVersion` changes.
- Wired `/admin/roles` to `rolesSlice` (`fetchRoleSummary`, `fetchPermissions`, `togglePermission`, `createStaffFromRoles`), normalizing backend flat permission flags into `RolePermission.roles` and syncing on `realtime.permissionsVersion`.
- Wired `/admin/users` to `usersSlice` (`fetchUsers`, `createUser`, `updateUser`, `toggleUserStatus`) with debounced search, role/status query filters, and toast feedback.

## Known problems
