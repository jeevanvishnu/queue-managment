import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import { createNewToken, updateTokenStage } from "../service/tokenService.js";

const visitTypeSchema = z.enum(["Walk-in", "Appointment"]);

const tokenStageSchema = z.enum([
  "Reception",
  "Vital Signs",
  "Consultation",
  "Completed",
]);

const tokenStatusSchema = z.enum([
  "Waiting",
  "In Progress",
  "On Hold",
  "Delayed",
  "Completed",
]);

const tokenIdParamSchema = z.object({
  id: z.string().uuid("Valid token UUID is required"),
});

const createTokenBodySchema = z.object({
  patientName: z.string().trim().min(1, "Patient name is required"),
  patientMeta: z.string().trim().optional(),
  visitType: visitTypeSchema,
  assignedTo: z.string().trim().optional(),
  doctorId: z
    .string()
    .uuid("Valid doctor UUID is required")
    .nullable()
    .optional(),
  slotDate: z.string().trim().nullable().optional(),
  slotTime: z.string().trim().nullable().optional(),
});

const vitalsSchema = z.object({
  bp: z.string().trim().min(1),
  temp: z.string().trim().min(1),
  hr: z.string().trim().min(1),
  spo2: z.string().trim().min(1),
  weight: z.string().trim().optional(),
});

const updateTokenStageBodySchema = z.object({
  stage: tokenStageSchema,
  status: tokenStatusSchema.optional(),
  assignedTo: z.string().trim().min(1).optional(),
  doctorId: z
    .string()
    .uuid("Valid doctor UUID is required")
    .nullable()
    .optional(),
  vitals: vitalsSchema.nullable().optional(),
  consultationNotes: z.string().trim().nullable().optional(),
});

/**
 * Issues a new Walk-in or Appointment token.
 */
export async function createToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createNewToken(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Advances or updates a token's stage, status, and optional clinical fields.
 */
export async function updateStage(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = tokenIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateTokenStageBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateTokenStage(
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
