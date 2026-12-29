import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  getDashboardBottlenecks,
  getDashboardSummary,
  getDashboardTokens,
} from "../service/dashboardService.js";

const dashboardPeriodQuerySchema = z.object({
  period: z.enum(["today", "weekly", "monthly"]).default("today"),
});

const dashboardTokensQuerySchema = z.object({
  period: z.enum(["today", "weekly", "monthly"]).default("today"),
  stage: z
    .enum(["Reception", "Vital Signs", "Consultation", "Completed"])
    .optional(),
  visitType: z.enum(["Walk-in", "Appointment"]).optional(),
  assignedTo: z.string().trim().min(1).optional(),
});

/**
 * Returns admin dashboard KPIs and stage counts for the requested period.
 */
export async function getSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = dashboardPeriodQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const summary = await getDashboardSummary(parsedQuery.data.period);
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
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = dashboardPeriodQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const bottlenecks = await getDashboardBottlenecks(parsedQuery.data.period);
    res.status(200).json({
      success: true,
      data: bottlenecks,
    });
  } catch (error) {
    next(error);
  }
}
