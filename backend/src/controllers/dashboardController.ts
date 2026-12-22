import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  getDashboardBottlenecks,
  getDashboardSummary,
  getDashboardTokens,
} from "../service/dashboardService.js";

const dashboardTokensQuerySchema = z.object({
  stage: z
    .enum(["Reception", "Vital Signs", "Consultation", "Completed"])
    .optional(),
  visitType: z.enum(["Walk-in", "Appointment"]).optional(),
  assignedTo: z.string().trim().min(1).optional(),
});

/**
 * Returns today's admin dashboard KPIs and stage counts.
 */
export async function getSummary(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const summary = await getDashboardSummary();
    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns filtered live tokens with computed waitMinutes.
 */
export async function getTokens(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = dashboardTokensQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const tokens = await getDashboardTokens(parsedQuery.data);
    res.status(200).json({
      success: true,
      data: tokens,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns bottleneck metrics for Reception, Vital Signs, and each doctor.
 */
export async function getBottlenecks(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const bottlenecks = await getDashboardBottlenecks();
    res.status(200).json({
      success: true,
      data: bottlenecks,
    });
  } catch (error) {
    next(error);
  }
}
