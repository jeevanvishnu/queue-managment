import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  createPublicKioskToken,
  getPublicDoctorTvDisplay,
  getPublicKioskDisplay,
  getPublicReceptionTvDisplay,
} from "../service/displayService.js";

const createPublicKioskTokenBodySchema = z.object({
  patientName: z.string().trim().min(1, "Patient name is required").max(255),
  mobile: z.string().trim().max(255).nullable().optional(),
  comments: z.string().trim().max(255).nullable().optional(),
  patientMeta: z.string().trim().max(255).nullable().optional(),
  visitType: z.enum(["Walk-in", "Appointment"]).optional(),
});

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

    const mobile =
      parsedBody.data.mobile ??
      parsedBody.data.patientMeta ??
      parsedBody.data.comments ??
      null;

    const token = await createPublicKioskToken({
      patientName: parsedBody.data.patientName,
      mobile,
      visitType: parsedBody.data.visitType,
    });

    res.status(201).json({
      success: true,
      data: token,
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
