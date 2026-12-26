import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  createStaffUser,
  listUsers,
  updateStaffUser,
  updateStaffUserStatus,
} from "../service/userService.js";

const userRoleSchema = z.enum([
  "Admin",
  "Receptionist",
  "Vitals Nurse",
  "Doctor",
]);

const userStatusSchema = z.enum(["Active", "Disabled"]);

const userIdParamSchema = z.object({
  id: z.string().uuid("Valid user UUID is required"),
});

const listUsersQuerySchema = z.object({
  role: userRoleSchema.optional(),
  status: userStatusSchema.optional(),
  search: z.string().trim().min(1).optional(),
});

const createUserBodySchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().optional(),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: userRoleSchema,
  assignedStation: z.string().trim().min(1, "Assigned station is required"),
  status: userStatusSchema.optional(),
});

const updateUserBodySchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, "First name cannot be empty")
      .optional(),
    lastName: z.string().trim().min(1, "Last name cannot be empty").optional(),
    email: z.string().trim().email("Valid email is required").optional(),
    phone: z.string().trim().optional(),
    password: z
      .string()
      .min(6, "Password must be at least 6 characters")
      .optional(),
    role: userRoleSchema.optional(),
    assignedStation: z
      .string()
      .trim()
      .min(1, "Assigned station cannot be empty")
      .optional(),
    status: userStatusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

const updateUserStatusBodySchema = z.object({
  status: userStatusSchema,
});

/**
 * Lists staff users with optional role, status, and search query filters.
 */
export async function getUsers(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = listUsersQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const users = await listUsers(parsedQuery.data);
    res.status(200).json({
      success: true,
      data: users,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Creates a new staff user (and linked doctor profile if role is Doctor).
 */
export async function createUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createUserBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createStaffUser(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates an existing staff user (and syncs linked doctor profile if applicable).
 */
export async function updateUser(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = userIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateUserBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateStaffUser(
      parsedParams.data.id,
      parsedBody.data,
    );
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates a staff user's Active/Disabled status (and syncs linked doctor status).
 */
export async function updateUserStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = userIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateUserStatusBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateStaffUserStatus(
      parsedParams.data.id,
      parsedBody.data.status,
    );
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
