import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  cancelAppointment,
  createAppointment,
  getDoctorSlotsForDate,
  listAppointments,
} from "../service/appointmentService.js";
import { isValidUaeMobile } from "../service/patientService.js";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^\d{2}:\d{2}$/;

const listAppointmentsQuerySchema = z.object({
  slotDate: z
    .string()
    .trim()
    .regex(dateRegex, "slotDate must be YYYY-MM-DD")
    .optional(),
  doctorId: z.string().uuid("Valid doctor UUID is required").optional(),
});

const getSlotsQuerySchema = z.object({
  doctorId: z.string().uuid("Valid doctor UUID is required"),
  slotDate: z
    .string()
    .trim()
    .regex(dateRegex, "slotDate must be YYYY-MM-DD")
    .optional(),
});

const createAppointmentBodySchema = z.object({
  doctorId: z.string().uuid("Valid doctor UUID is required"),
  patientName: z.string().trim().min(1, "Patient name is required").max(255),
  mobile: z
    .string()
    .trim()
    .min(1, "Mobile number is required")
    .max(64)
    .refine(
      isValidUaeMobile,
      "Please enter a valid UAE mobile number starting with +971.",
    ),
  slotDate: z.string().trim().regex(dateRegex, "slotDate must be YYYY-MM-DD"),
  slotTime: z.string().trim().regex(timeRegex, "slotTime must be HH:mm"),
});

const appointmentIdParamSchema = z.object({
  id: z.string().uuid("Valid appointment UUID is required"),
});

/**
 * Lists appointments filtered by optional slotDate and doctorId.
 */
export async function getAppointmentsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = listAppointmentsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const appointments = await listAppointments(parsedQuery.data);
    res.status(200).json({
      success: true,
      data: appointments,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns daily slots (Booked vs Available) for a doctor and date.
 */
export async function getDoctorSlotsHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = getSlotsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const result = await getDoctorSlotsForDate(
      parsedQuery.data.doctorId,
      parsedQuery.data.slotDate,
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Books a new appointment for a patient (Receptionist flow).
 */
export async function postAppointmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createAppointmentBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createAppointment(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Cancels a Booked appointment.
 */
export async function cancelAppointmentHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = appointmentIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const updated = await cancelAppointment(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
