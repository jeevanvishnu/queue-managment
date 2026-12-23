import type { NextFunction, Request, Response } from "express";
import { getVitalsQueue, getVitalsSummary } from "../service/vitalsService.js";

/**
 * Returns Vital Signs Station KPI summary.
 */
export async function getSummary(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const summary = await getVitalsSummary();
    res.status(200).json({
      success: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Returns Vital Signs FIFO queue.
 */
export async function getQueue(
  _req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const queue = await getVitalsQueue();
    res.status(200).json({
      success: true,
      data: queue,
    });
  } catch (error) {
    next(error);
  }
}
