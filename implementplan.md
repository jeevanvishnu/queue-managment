# Slice 1 Implementation Plan — Frontend API Client

## Scope & Constraints
- **Slice 1 only**: Create the frontend API client (`frontend/lib/apiClient.ts`).
- **Do not** touch `/backend` (if CORS needs changes, report it instead of editing).
- **Do not** install any packages.
- **Do not** build any pages yet.
- **Do not** read or print `.env` files.
- **Strict TypeScript**: No `any` type anywhere; follow `frontend/AGENTS.md` naming conventions (functions start with a verb, `camelCase` functions/variables, `PascalCase` classes/types).

---

## Planned Changes

### 1. Create `frontend/lib/apiClient.ts`
- **Base URL**:
  - Read `process.env.NEXT_PUBLIC_API_URL` and strip any trailing slash so paths like `/api/auth/me` join cleanly.
  - Throw a clear error if `NEXT_PUBLIC_API_URL` is not configured when making a request.
- **Request Defaults**:
  - Enforce `credentials: "include"` on every `fetch` call (for HTTP-only cookie JWT auth).
  - Set `Accept: "application/json"` on all requests and `Content-Type: "application/json"` when a JSON request body is provided.
- **Typed Response & Error Shapes (No `any`)**:
  - `ApiSuccessResponse<T>`: `{ success: true; data: T; message?: string }`
  - `ApiErrorResponse`: `{ success: false; message: string; details?: unknown }`
  - `ApiError` class (`status: number`, `message: string`, `details?: unknown`)
- **One Common Error Handler**:
  - `handleApiError(response: Response): Promise<never>` (and network-error handling in `requestJson`):
    - Parses backend JSON `{ success: false, message, details }` safely using `unknown` + type guards.
    - Maps status codes `401`, `403`, `404`, `409`, `500` (and other non-2xx statuses like `400`) to normalized, descriptive `ApiError` instances.
- **Typed HTTP Methods**:
  - `apiGet<T>(path: string, options?: ApiRequestOptions): Promise<T>`
  - `apiPost<T, TBody = unknown>(path: string, body?: TBody, options?: ApiRequestOptions): Promise<T>`
  - `apiPatch<T, TBody = unknown>(path: string, body?: TBody, options?: ApiRequestOptions): Promise<T>`
  - `apiDelete<T>(path: string, options?: ApiRequestOptions): Promise<T>`
  - `getAuthMe()`: typed wrapper for `GET /api/auth/me` to support the Slice 1 verification check.

---

## Verification Plan (After Approval)
1. Run `npm run build` in `frontend/` and confirm `0` errors.
2. Verify a test call to `GET /api/auth/me` reaches the backend with `credentials: "include"` (`401` when unauthenticated is expected and confirms connectivity) and check that there are no CORS errors in the browser console.
   - If a CORS mismatch occurs, report the required `FRONTEND_URL` / CORS update without modifying `/backend`.
