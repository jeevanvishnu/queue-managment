import type { EffectivePermission, StaffRole, StaffStatus } from "./types";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  details?: unknown;
}

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "INTERNAL_ERROR"
  | "NETWORK_ERROR"
  | "UNKNOWN_ERROR";

export type ApiQueryValue = string | number | boolean | null | undefined;
export type ApiQueryParams = Record<string, ApiQueryValue>;

export interface ApiRequestOptions {
  headers?: HeadersInit;
  signal?: AbortSignal;
  cache?: RequestCache;
  params?: ApiQueryParams;
}

export interface AuthUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  role: StaffRole;
  assignedStation: string;
  status: StaffStatus;
  lastLoginAt: string | null;
  linkedDoctorId?: string;
}

export interface AuthMePayload {
  user: AuthUser;
  permissions: EffectivePermission[];
  token?: string;
}

const AUTH_TOKEN_STORAGE_KEY = "clinic_auth_token";

/**
 * Stores or clears the fallback Bearer token for cross-origin deployments
 * where browsers block third-party cookies.
 */
export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    if (token) {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted browser contexts.
  }
}

function getAuthToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

/**
 * Structured error thrown by the frontend API client for HTTP and network failures.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details?: unknown;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

const DEFAULT_ERROR_MESSAGES: Record<number, { code: ApiErrorCode; message: string }> = {
  400: { code: "BAD_REQUEST", message: "Invalid request parameters." },
  401: { code: "UNAUTHORIZED", message: "Authentication required. Please sign in." },
  403: { code: "FORBIDDEN", message: "You do not have permission to perform this action." },
  404: { code: "NOT_FOUND", message: "The requested resource was not found." },
  409: { code: "CONFLICT", message: "Request conflicts with existing data." },
  500: { code: "INTERNAL_ERROR", message: "An unexpected server error occurred." },
};

type UnauthorizedHandler = () => void;

let unauthorizedHandler: UnauthorizedHandler | null = null;

/**
 * Registers a callback invoked whenever an API request receives HTTP 401.
 */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

/**
 * Extracts a user-friendly error message from an unknown thrown value.
 */
export function getApiErrorMessage(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (error instanceof ApiError) {
    return error.message;
  }
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }
  return fallback;
}

function getApiBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!baseUrl) {
    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "NEXT_PUBLIC_API_URL is not configured.",
    );
  }
  return baseUrl.replace(/\/+$/, "");
}

function buildQueryString(params?: ApiQueryParams): string {
  if (!params) {
    return "";
  }

  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    searchParams.set(key, String(value));
  }

  const query = searchParams.toString();
  return query.length > 0 ? `?${query}` : "";
}

function buildRequestUrl(path: string, params?: ApiQueryParams): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}${buildQueryString(params)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseErrorPayload(payload: unknown): { message?: string; details?: unknown } {
  if (!isRecord(payload)) {
    return {};
  }

  const message =
    typeof payload.message === "string" && payload.message.trim().length > 0
      ? payload.message
      : undefined;

  return {
    message,
    details: payload.details,
  };
}

async function readJsonSafely(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return null;
  }

  try {
    return (await response.json()) as unknown;
  } catch {
    return null;
  }
}

/**
 * Common HTTP error handler normalizing 401, 403, 404, 409, 500, and other failures.
 */
async function handleApiError(response: Response): Promise<never> {
  if (response.status === 401 && unauthorizedHandler) {
    unauthorizedHandler();
  }

  const payload = await readJsonSafely(response);
  const parsed = parseErrorPayload(payload);
  const mapped = DEFAULT_ERROR_MESSAGES[response.status];

  const code: ApiErrorCode =
    mapped?.code ?? (response.status >= 500 ? "INTERNAL_ERROR" : "UNKNOWN_ERROR");
  const message =
    parsed.message ??
    mapped?.message ??
    `Request failed with status ${response.status}.`;

  throw new ApiError(response.status, code, message, parsed.details);
}

async function requestJson<T>(
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  body?: unknown,
  options?: ApiRequestOptions,
): Promise<T> {
  const headers = new Headers(options?.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  const token = getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const hasBody = body !== undefined;
  if (hasBody && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;
  try {
    response = await fetch(buildRequestUrl(path, options?.params), {
      method,
      headers,
      body: hasBody ? JSON.stringify(body) : undefined,
      credentials: "include",
      signal: options?.signal,
      cache: options?.cache,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Network request failed.";
    throw new ApiError(0, "NETWORK_ERROR", message);
  }

  if (!response.ok) {
    return handleApiError(response);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await readJsonSafely(response);
  if (isRecord(payload) && payload.success === true && "data" in payload) {
    return payload.data as T;
  }

  return payload as T;
}

/**
 * Sends a typed GET request with credentials included.
 */
export function apiGet<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  return requestJson<T>("GET", path, undefined, options);
}

/**
 * Sends a typed POST request with credentials included.
 */
export function apiPost<T, TBody = unknown>(
  path: string,
  body?: TBody,
  options?: ApiRequestOptions,
): Promise<T> {
  return requestJson<T>("POST", path, body, options);
}

/**
 * Sends a typed PATCH request with credentials included.
 */
export function apiPatch<T, TBody = unknown>(
  path: string,
  body?: TBody,
  options?: ApiRequestOptions,
): Promise<T> {
  return requestJson<T>("PATCH", path, body, options);
}

/**
 * Sends a typed PUT request with credentials included.
 */
export function apiPut<T, TBody = unknown>(
  path: string,
  body?: TBody,
  options?: ApiRequestOptions,
): Promise<T> {
  return requestJson<T>("PUT", path, body, options);
}

/**
 * Sends a typed DELETE request with credentials included.
 */
export function apiDelete<T>(path: string, options?: ApiRequestOptions): Promise<T> {
  return requestJson<T>("DELETE", path, undefined, options);
}

/**
 * Uploads a binary File (image/* or video/*) directly to the backend with credentials included.
 */
export async function apiUploadBinary<T>(
  path: string,
  file: File,
  options?: ApiRequestOptions,
): Promise<T> {
  const headers = new Headers(options?.headers);
  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }
  const token = getAuthToken();
  if (token && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (file.type && !headers.has("Content-Type")) {
    headers.set("Content-Type", file.type);
  }

  let response: Response;
  try {
    response = await fetch(buildRequestUrl(path, options?.params), {
      method: "POST",
      headers,
      body: file,
      credentials: "include",
      signal: options?.signal,
      cache: options?.cache,
    });
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Network request failed.";
    throw new ApiError(0, "NETWORK_ERROR", message);
  }

  if (!response.ok) {
    return handleApiError(response);
  }

  const payload = await readJsonSafely(response);
  if (isRecord(payload) && payload.success === true && "data" in payload) {
    return payload.data as T;
  }

  return payload as T;
}

/**
 * Fetches the current authenticated staff session from GET /api/auth/me.
 */
export function getAuthMe(options?: ApiRequestOptions): Promise<AuthMePayload> {
  return apiGet<AuthMePayload>("/api/auth/me", options);
}
