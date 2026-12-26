import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { UserRole } from "../models/userModel.js";
import {
  findRolePermissionById,
  findUserById,
} from "../repositories/authRepository.js";
import { isRoleEnabledForPermission } from "../service/authService.js";
import { AppError } from "./errorMiddleware.js";

export const AUTH_COOKIE_NAME = "auth_token";

interface JwtClaims {
  sub?: string;
  role?: UserRole;
}

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError(500, "JWT_SECRET environment variable is not set");
  }
  return secret;
}

/**
 * Verifies the HTTP-only JWT cookie and attaches the authenticated user to req.user.
 */
export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const cookies = req.cookies as Record<string, string | undefined>;
    const authHeader = req.headers.authorization;
    const bearerToken =
      typeof authHeader === "string" && authHeader.startsWith("Bearer ")
        ? authHeader.slice(7).trim()
        : undefined;
    const token = cookies?.[AUTH_COOKIE_NAME] || bearerToken;

    if (!token) {
      throw new AppError(401, "Authentication required");
    }

    let decoded: JwtClaims;
    try {
      decoded = jwt.verify(token, getJwtSecret()) as JwtClaims;
    } catch {
      throw new AppError(401, "Invalid or expired authentication token");
    }

    if (!decoded.sub) {
      throw new AppError(401, "Invalid authentication token");
    }

    const user = await findUserById(decoded.sub);
    if (!user) {
      throw new AppError(401, "Authentication required");
    }

    if (user.status === "Disabled") {
      throw new AppError(403, "Account is disabled");
    }

    req.user = {
      id: user.id,
      role: user.role,
      assignedStation: user.assignedStation,
    };
    next();
  } catch (error) {
    next(error);
  }
}

/**
 * Restricts route access to one of the specified staff roles.
 */
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(401, "Authentication required"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(403, "Insufficient role permissions"));
      return;
    }

    next();
  };
}

/**
 * Checks role_permissions in the database for the current user's role.
 */
export function requirePermission(capabilityId: string) {
  return requireAnyPermission(capabilityId);
}

/**
 * Checks that at least one of the given capability IDs is enabled for the current user's role.
 */
export function requireAnyPermission(...capabilityIds: string[]) {
  return async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      if (!req.user) {
        throw new AppError(401, "Authentication required");
      }

      if (req.user.role === "Admin") {
        next();
        return;
      }

      const role = req.user.role;
      const checks = await Promise.all(
        capabilityIds.map((id) => findRolePermissionById(id)),
      );
      const allowed = checks.some(
        (permission) =>
          permission !== null && isRoleEnabledForPermission(permission, role),
      );

      if (!allowed) {
        throw new AppError(403, "You do not have permission for this action");
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}
