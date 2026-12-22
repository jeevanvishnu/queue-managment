import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  getRolePermissions,
  getRoleSummary,
  updateRolePermission,
} from "../service/roleService.js";

const permissionIdParamSchema = z.object({
  id: z.string().trim().min(1, "Permission ID is required"),
});

const updateRolePermissionBodySchema = z.object({
  role: z.enum(["Admin", "Receptionist", "Vitals Nurse", "Doctor"]),
  enabled: z.boolean(),
});

/**
 * Returns the 4 system roles with active login counts.
 */
export async function getSummary(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const summary = await getRoleSummary();
    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns the role permission matrix for all capabilities.
 */
export async function getPermissions(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const permissions = await getRolePermissions();
    res.status(200).json({
      success: true,
      data: permissions,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Toggles a capability permission for a non-Admin role.
 */
export async function updatePermission(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = permissionIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateRolePermissionBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateRolePermission(
      parsedParams.data.id,
      parsedBody.data.role,
      parsedBody.data.enabled,
    );

    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
