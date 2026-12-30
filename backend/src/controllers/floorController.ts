import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  createAdminFloor,
  deleteAdminFloor,
  getAdminFloors,
  updateAdminFloor,
  updateAdminFloorStatus,
} from "../service/floorService.js";

const floorIdParamSchema = z.object({
  id: z.string().uuid("Invalid floor assignment ID"),
});

const listFloorsQuerySchema = z.object({
  floor: z.string().trim().optional(),
  active: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

const createFloorBodySchema = z.object({
  floor: z.string().trim().min(1, "Floor name or number is required").max(100),
  roomNo: z.string().trim().max(100).optional(),
  specialist: z
    .string()
    .trim()
    .min(1, "Specialist or department is required")
    .max(255),
  doctorId: z.string().uuid("Invalid doctor ID").nullable().optional(),
  doctorName: z.string().trim().min(1, "Doctor name is required").max(255),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const updateFloorBodySchema = z
  .object({
    floor: z.string().trim().min(1).max(100).optional(),
    roomNo: z.string().trim().max(100).optional(),
    specialist: z.string().trim().min(1).max(255).optional(),
    doctorId: z.string().uuid("Invalid doctor ID").nullable().optional(),
    doctorName: z.string().trim().min(1).max(255).optional(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one floor assignment field must be provided",
  });

const updateFloorStatusBodySchema = z.object({
  active: z.boolean().optional(),
});

/**
 * Handles GET /api/admin/floors.
 */
export async function listFloors(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = listFloorsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsedQuery.error.issues[0]?.message ?? "Invalid query parameters",
      );
    }

    const floors = await getAdminFloors(parsedQuery.data);
    res.status(200).json(floors);
  } catch (error) {
    next(error);
  }
}

/**
 * Handles POST /api/admin/floors.
 */
export async function postFloor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createFloorBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsedBody.error.issues[0]?.message ?? "Invalid floor assignment data",
      );
    }

    const created = await createAdminFloor(parsedBody.data);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
}

/**
 * Handles PATCH /api/admin/floors/:id.
 */
export async function patchFloor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = floorIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsedParams.error.issues[0]?.message ?? "Invalid floor assignment ID",
      );
    }

    const parsedBody = updateFloorBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsedBody.error.issues[0]?.message ?? "Invalid floor update payload",
      );
    }

    const updated = await updateAdminFloor(
      parsedParams.data.id,
      parsedBody.data,
    );
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

/**
 * Handles PATCH /api/admin/floors/:id/status.
 */
export async function patchFloorStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = floorIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsedParams.error.issues[0]?.message ?? "Invalid floor assignment ID",
      );
    }

    const parsedBody = updateFloorStatusBodySchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsedBody.error.issues[0]?.message ?? "Invalid floor status payload",
      );
    }

    const updated = await updateAdminFloorStatus(
      parsedParams.data.id,
      parsedBody.data.active,
    );
    res.status(200).json(updated);
  } catch (error) {
    next(error);
  }
}

/**
 * Handles DELETE /api/admin/floors/:id.
 */
export async function removeFloor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = floorIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        parsedParams.error.issues[0]?.message ?? "Invalid floor assignment ID",
      );
    }

    const deleted = await deleteAdminFloor(parsedParams.data.id);
    res.status(200).json({
      message: "Floor assignment deleted",
      floor: deleted,
    });
  } catch (error) {
    next(error);
  }
}
