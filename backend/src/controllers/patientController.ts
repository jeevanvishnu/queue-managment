import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  deleteRegisteredPatient,
  getRegisteredPatients,
  updateRegisteredPatient,
} from "../service/patientService.js";

const listPatientsQuerySchema = z.object({
  search: z.string().trim().max(255).optional(),
});

const patientIdParamSchema = z.object({
  id: z.string().uuid("Invalid patient ID"),
});

const updatePatientBodySchema = z
  .object({
    patientName: z
      .string()
      .trim()
      .min(1, "Patient name cannot be empty")
      .max(255)
      .optional(),
    phone: z
      .string()
      .trim()
      .min(1, "Phone number cannot be empty")
      .max(64)
      .optional(),
    visitCount: z
      .number()
      .int("Visit count must be a whole number")
      .min(0, "Visit count cannot be negative")
      .optional(),
  })
  .refine(
    (data) =>
      data.patientName !== undefined ||
      data.phone !== undefined ||
      data.visitCount !== undefined,
    { message: "At least one field must be provided to update" },
  );

/**
 * Lists registered patients with optional name/phone search.
 */
export async function getPatients(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = listPatientsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(
        400,
        "Invalid query parameters",
        parsedQuery.error.issues,
      );
    }

    const result = await getRegisteredPatients(parsedQuery.data.search);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates a registered patient's name, phone number, or visit count.
 */
export async function patchPatient(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = patientIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Invalid patient ID", parsedParams.error.issues);
    }

    const parsedBody = updatePatientBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateRegisteredPatient(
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
 * Deletes a registered patient record.
 */
export async function deletePatient(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = patientIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Invalid patient ID", parsedParams.error.issues);
    }

    const deleted = await deleteRegisteredPatient(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: deleted,
    });
  } catch (error) {
    next(error);
  }
}
