import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  getReceptionQueue,
  getReceptionSummary,
} from "../service/receptionService.js";

const receptionQueueQuerySchema = z.object({
  visitType: z.enum(["All", "Walk-in", "Appointment"]).optional(),
});

/**
 * Returns Receptionist Console KPI summary.
 */
export async function getSummary(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const summary = await getReceptionSummary();
    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns Reception FIFO queue with optional visitType filter.
 */
export async function getQueue(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = receptionQueueQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const queue = await getReceptionQueue(parsedQuery.data.visitType);
    res.status(200).json({
      success: true,
      data: queue,
    });
  } catch (error) {
    next(error);
  }
}
