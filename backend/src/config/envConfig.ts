import dotenv from "dotenv";
import path from "node:path";

const envFile =
  process.env.NODE_ENV === "production"
    ? ".env.production"
    : ".env.development";

dotenv.config({ path: path.resolve(process.cwd(), envFile) });

function readRequiredUrl(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} environment variable is not set`);
  }
  return value.replace(/\/+$/, "");
}

/**
 * Returns the configured frontend origin URL without a trailing slash.
 */
export function getFrontendUrl(): string {
  return readRequiredUrl("FRONTEND_URL");
}

/**
 * Returns the configured backend base URL without a trailing slash.
 */
export function getBackendUrl(): string {
  return readRequiredUrl("BACKEND_URL");
}

/**
 * Returns the HTTP server port from PORT, defaulting to 5000.
 */
export function getPort(): number {
  const parsed = Number(process.env.PORT ?? 5000);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    throw new Error("PORT environment variable must be a positive number");
  }
  return parsed;
}
