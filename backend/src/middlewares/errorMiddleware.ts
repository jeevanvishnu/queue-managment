import type { NextFunction, Request, Response } from "express";
import logger from "../config/logger.js";

/**
 * Structured application error carrying an HTTP status code and optional details.
 */
export class AppError extends Error {
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(statusCode: number, message: string, details?: unknown) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * Forwards unmatched routes as a 404 AppError to the global error handler.
 */
export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

interface HttpErrorLike extends Error {
  status?: number;
  statusCode?: number;
  type?: string;
}

/**
 * Global Express error-handling middleware returning consistent JSON responses.
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  const httpErr = err as HttpErrorLike;
  let statusCode = 500;
  let message = "Internal server error";

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
  } else if (
    httpErr.type === "entity.too.large" ||
    httpErr.status === 413 ||
    httpErr.statusCode === 413
  ) {
    statusCode = 413;
    message = "Request payload exceeds the maximum allowed size";
  } else if (
    httpErr.type === "entity.parse.failed" ||
    httpErr.status === 400 ||
    httpErr.statusCode === 400
  ) {
    statusCode = 400;
    message = "Invalid request payload";
  }

  if (statusCode >= 500) {
    logger.error(
      `${req.method} ${req.originalUrl} -> ${statusCode}: ${err.stack ?? err.message}`,
    );
  } else {
    logger.warn(
      `${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`,
    );
  }

  const payload: { success: false; message: string; details?: unknown } = {
    success: false,
    message,
  };

  if (err instanceof AppError && err.details !== undefined) {
    payload.details = err.details;
  }

  res.status(statusCode).json(payload);
}
