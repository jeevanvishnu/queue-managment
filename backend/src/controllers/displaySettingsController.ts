import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  getAdminKioskSettings,
  getAdminTvSettings,
  updateAdminKioskSettings,
  updateAdminTvSettings,
} from "../service/displaySettingsService.js";

const updateKioskConfigBodySchema = z
  .object({
    kioskDisplayEnabled: z.boolean().optional(),
    kioskOfflineMessage: z.string().trim().min(1).max(1000).optional(),
    headline: z.string().trim().min(1).max(255).optional(),
    showLogo: z.boolean().optional(),
    enableWalkIn: z.boolean().optional(),
    enableAppointment: z.boolean().optional(),
    footerNote: z.string().trim().max(500).optional(),
    languages: z.array(z.string().trim().min(1).max(20)).min(1).optional(),
    adsScreenText: z.string().trim().max(1000).optional(),
    adsLayoutMode: z
      .enum([
        "Split Screen",
        "Side by Side",
        "Bottom Banner",
        "Full Screen",
        "Off",
      ])
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one kiosk configuration field must be provided",
  });

const updateTvConfigBodySchema = z
  .object({
    tvDisplayEnabled: z.boolean().optional(),
    receptionTvEnabled: z.boolean().optional(),
    doctorTvEnabled: z.boolean().optional(),
    tvOfflineMessage: z.string().trim().min(1).max(1000).optional(),
    layoutMode: z
      .enum(["Split View", "Stage-wise Board", "Doctor-wise Grid"])
      .optional(),
    showRoomNumber: z.boolean().optional(),
    showDoctorName: z.boolean().optional(),
    showWaitEstimate: z.boolean().optional(),
    tickerEnabled: z.boolean().optional(),
    tickerText: z.string().trim().max(1000).optional(),
    chimeEnabled: z.boolean().optional(),
    voiceCalloutEnabled: z.boolean().optional(),
    refreshSeconds: z
      .union([z.literal(5), z.literal(10), z.literal(15)])
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one TV configuration field must be provided",
  });

/**
 * Returns the Self-Service Kiosk configuration for Admin Kiosk Management.
 */
export async function getKioskConfig(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const config = await getAdminKioskSettings();
    res.status(200).json({
      success: true,
      data: config,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates the Self-Service Kiosk configuration.
 */
export async function putKioskConfig(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = updateKioskConfigBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateAdminKioskSettings(parsedBody.data);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns the TV Waiting-Room Display configuration for Admin Kiosk Management.
 */
export async function getTvConfig(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const config = await getAdminTvSettings();
    res.status(200).json({
      success: true,
      data: config,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates the TV Waiting-Room Display configuration.
 */
export async function putTvConfig(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = updateTvConfigBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateAdminTvSettings(parsedBody.data);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}
