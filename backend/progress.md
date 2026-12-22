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

## Known problems
