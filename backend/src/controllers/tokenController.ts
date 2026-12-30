import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  callToken,
  completeToken,
  createNewReceptionToken,
  createNewReportToken,
  createNewRevisitToken,
  createNewToken,
  createNewVitalToken,
  holdToken,
  recallToken,
  removeToken,
  transferTokenToDoctor,
  updateTokenStage,
} from "../service/tokenService.js";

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
  patientMeta: z.string().trim().nullable().optional(),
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

const createReceptionTokenBodySchema = z.object({
  patientName: z.string().trim().min(1, "Patient name is required"),
  comments: z.string().trim().nullable().optional(),
  visitType: visitTypeSchema.optional(),
  slotDate: z.string().trim().nullable().optional(),
  slotTime: z.string().trim().nullable().optional(),
});

const createVitalTokenBodySchema = z.object({
  patientName: z.string().trim().min(1, "Patient name is required"),
  comments: z.string().trim().optional(),
  visitType: visitTypeSchema.optional(),
  doctorId: z
    .string()
    .uuid("Valid doctor UUID is required")
    .nullable()
    .optional(),
});

const createReportTokenBodySchema = z.object({
  patientName: z.string().trim().min(1, "Patient name is required"),
  doctorId: z.string().uuid("Valid doctor UUID is required"),
  comments: z.string().trim().nullable().optional(),
  visitType: visitTypeSchema.optional(),
});

const createRevisitTokenBodySchema = z.object({
  patientName: z.string().trim().min(1, "Patient name is required"),
  comments: z.string().trim().nullable().optional(),
  visitType: visitTypeSchema.optional(),
  doctorId: z
    .string()
    .uuid("Valid doctor UUID is required")
    .nullable()
    .optional(),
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
 * Issues a new token directly in the Reception stage.
 */
export async function createReceptionToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createReceptionTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createNewReceptionToken(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Issues a new token directly in the Vital Signs stage.
 */
export async function createVitalToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createVitalTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createNewVitalToken(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Issues a new Report token directly in the Consultation stage for the selected doctor.
 */
export async function createReportToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createReportTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createNewReportToken(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Issues a new Revisit token directly in the Vital Signs stage.
 */
export async function createRevisitToken(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createRevisitTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createNewRevisitToken(parsedBody.data);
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

const callTokenBodySchema = z
  .object({
    assignedTo: z.string().trim().min(1).optional(),
  })
  .optional();

/**
 * Marks a token as In Progress at its current stage.
 */
export async function callTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = tokenIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = callTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await callToken(
      parsedParams.data.id,
      parsedBody.data?.assignedTo,
      req.user?.assignedStation,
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
 * Broadcasts a WebSocket recall event for a token without changing stage or status.
 */
export async function recallTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = tokenIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const recalled = await recallToken(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: recalled,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Sets a token's status to On Hold.
 */
export async function holdTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = tokenIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const updated = await holdToken(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

const transferTokenBodySchema = z.object({
  doctorId: z.string().uuid("Valid doctor UUID is required"),
});

/**
 * Transfers a token from Vital Signs to Consultation for a selected doctor.
 */
export async function transferTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = tokenIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = transferTokenBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await transferTokenToDoctor(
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
 * Completes a consultation token and resets doctor status.
 */
export async function completeTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = tokenIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const updated = await completeToken(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Removes/cancels a token from the queue.
 */
export async function deleteTokenHandler(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = tokenIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const deleted = await removeToken(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: deleted,
    });
  } catch (error) {
    next(error);
  }
}
