import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  createPublicKioskToken,
  getPublicDoctorTvDisplay,
  getPublicFloorDisplay,
  getPublicKioskAppointmentDoctors,
  getPublicKioskDisplay,
  getPublicReceptionTvDisplay,
  verifyPublicKioskAppointment,
} from "../service/displayService.js";
import { isValidUaeMobile } from "../service/patientService.js";

const createPublicKioskTokenBodySchema = z.object({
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
  visitType: z.enum(["Walk-in", "Appointment"]).optional(),
});

const verifyKioskAppointmentBodySchema = z.object({
  doctorId: z.string().uuid("Valid doctor UUID is required"),
  slotTime: z
    .string()
    .trim()
    .regex(/^\d{2}:\d{2}$/, "Valid slot time (HH:mm) is required"),
  mobile: z
    .string()
    .trim()
    .min(1, "Mobile number is required")
    .max(64)
    .refine(
      isValidUaeMobile,
      "Please enter a valid UAE mobile number starting with +971.",
    ),
});

/**
 * Returns today's appointment-enabled doctors and their slot grids for the public kiosk.
 */
export async function getKioskAppointmentDoctors(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = await getPublicKioskAppointmentDoctors();
    res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Verifies a booked appointment at the public kiosk and issues a Reception token.
 */
export async function postKioskAppointmentVerify(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = verifyKioskAppointmentBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const result = await verifyPublicKioskAppointment(parsedBody.data);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns public Self-Service Kiosk display settings, offline message, and active ads.
 */
export async function getKioskDisplay(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = await getPublicKioskDisplay();
    res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Creates a self-service reception token from the public kiosk screen.
 */
export async function postKioskToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createPublicKioskTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const result = await createPublicKioskToken({
      patientName: parsedBody.data.patientName,
      mobile: parsedBody.data.mobile,
      visitType: parsedBody.data.visitType,
    });

    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns public Reception TV waiting-room display status, queue rows, and active ads.
 */
export async function getReceptionTvDisplay(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = await getPublicReceptionTvDisplay();
    res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
}

const floorSlugParamSchema = z.object({
  floorSlug: z.string().trim().min(1, "Floor slug is required").max(120),
});

/**
 * Returns public Doctor TV waiting-room display status, queue rows, and active ads.
 */
export async function getDoctorTvDisplay(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const payload = await getPublicDoctorTvDisplay();
    res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns public floor directory display status, active doctors for that floor, and active ads.
 */
export async function getFloorDisplay(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = floorSlugParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const payload = await getPublicFloorDisplay(parsedParams.data.floorSlug);
    res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (error) {
    next(error);
  }
}
