import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  createDoctorProfile,
  deleteDoctorProfile,
  getDoctorConsole,
  listDoctors,
  updateDoctorProfile,
} from "../service/doctorService.js";

const doctorStatusSchema = z.enum([
  "Available",
  "In Consultation",
  "On Break",
  "Offline",
]);

const doctorIdParamSchema = z.object({
  id: z.string().uuid("Valid doctor UUID is required"),
});

const listDoctorsQuerySchema = z.object({
  status: doctorStatusSchema.optional(),
  search: z.string().trim().min(1).optional(),
});

const createDoctorBodySchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().trim().min(1, "Last name is required"),
  qualification: z.string().trim().min(1, "Qualification is required"),
  specialty: z.string().trim().min(1, "Specialty is required"),
  room: z.string().trim().min(1, "Room is required"),
  shiftHours: z.string().trim().min(1, "Shift hours are required"),
  status: doctorStatusSchema.optional(),
  linkedUserId: z
    .string()
    .uuid("Valid user UUID is required")
    .nullable()
    .optional(),
});

const updateDoctorBodySchema = z
  .object({
    firstName: z
      .string()
      .trim()
      .min(1, "First name cannot be empty")
      .optional(),
    lastName: z
      .string()
      .trim()
      .min(1, "Last name cannot be empty")
      .optional(),
    qualification: z
      .string()
      .trim()
      .min(1, "Qualification cannot be empty")
      .optional(),
    specialty: z.string().trim().min(1, "Specialty cannot be empty").optional(),
    room: z.string().trim().min(1, "Room cannot be empty").optional(),
    shiftHours: z
      .string()
      .trim()
      .min(1, "Shift hours cannot be empty")
      .optional(),
    status: doctorStatusSchema.optional(),
    linkedUserId: z
      .string()
      .uuid("Valid user UUID is required")
      .nullable()
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided to update",
  });

/**
 * Returns doctor summary counts and filtered doctor list with live queueLoad.
 */
export async function getDoctors(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = listDoctorsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const result = await listDoctors(parsedQuery.data);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Creates a new doctor profile.
 */
export async function createDoctor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createDoctorBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createDoctorProfile(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates an existing doctor profile.
 */
export async function updateDoctor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = doctorIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateDoctorBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateDoctorProfile(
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
 * Deletes a doctor profile if they have no active tokens in queue.
 */
export async function deleteDoctor(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = doctorIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const deleted = await deleteDoctorProfile(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: deleted,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns Doctor Consultation Console KPIs, active patient, and FIFO waiting queue.
 */
export async function getDoctorConsoleHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = doctorIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const result = await getDoctorConsole(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}
