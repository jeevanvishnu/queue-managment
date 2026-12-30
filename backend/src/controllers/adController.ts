import type { NextFunction, Request, Response } from "express";
import { z } from "zod";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  createAdRecord,
  createBottomTextRecord,
  deleteAdRecord,
  deleteBottomTextRecord,
  getAds,
  getBottomTexts,
  updateAdRecord,
  updateAdStatus,
  updateBottomTextRecord,
  uploadAdMedia,
} from "../service/adService.js";

const adIdParamSchema = z.object({
  id: z.string().uuid("Invalid advertisement ID"),
});

const adDisplayTargetSchema = z.enum([
  "all",
  "kiosk",
  "reception",
  "doctor",
  "floor",
]);

const listAdsQuerySchema = z.object({
  displayTarget: adDisplayTargetSchema.optional(),
  targetFloor: z.string().trim().min(1).max(100).optional(),
  active: z
    .enum(["true", "false"])
    .transform((value) => value === "true")
    .optional(),
});

const uploadBase64BodySchema = z.object({
  dataUrl: z.string().min(1).optional(),
  base64: z.string().min(1).optional(),
  mimeType: z.string().trim().min(1).optional(),
});

const createAdBodySchema = z.object({
  title: z.string().trim().min(1, "Ad title is required").max(255),
  mediaType: z.enum(["image", "video"]),
  cloudinaryPublicId: z
    .string()
    .trim()
    .min(1, "cloudinaryPublicId is required")
    .max(500),
  cloudinaryUrl: z
    .string()
    .trim()
    .url("cloudinaryUrl must be a valid URL")
    .max(1000),
  durationSec: z.number().int().min(3).max(120).optional(),
  displayTarget: adDisplayTargetSchema.optional(),
  targetFloor: z.string().trim().max(100).nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const updateAdBodySchema = z
  .object({
    title: z.string().trim().min(1).max(255).optional(),
    mediaType: z.enum(["image", "video"]).optional(),
    cloudinaryPublicId: z.string().trim().min(1).max(500).optional(),
    cloudinaryUrl: z.string().trim().url().max(1000).optional(),
    durationSec: z.number().int().min(3).max(120).optional(),
    displayTarget: adDisplayTargetSchema.optional(),
    targetFloor: z.string().trim().max(100).nullable().optional(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one advertisement field must be provided",
  });

const createBottomTextBodySchema = z.object({
  text: z.string().trim().min(1, "Screen text is required").max(1000),
  displayTarget: adDisplayTargetSchema.optional(),
  targetFloor: z.string().trim().max(100).nullable().optional(),
  active: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const updateBottomTextBodySchema = z
  .object({
    text: z
      .string()
      .trim()
      .min(1, "Screen text cannot be empty")
      .max(1000)
      .optional(),
    displayTarget: adDisplayTargetSchema.optional(),
    targetFloor: z.string().trim().max(100).nullable().optional(),
    active: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one bottom screen text field must be provided",
  });

const updateAdStatusBodySchema = z.object({
  active: z.boolean().optional(),
});

function parseBase64Upload(rawBody: unknown): {
  buffer: Buffer;
  mimeType: string;
} {
  const parsed = uploadBase64BodySchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new AppError(400, "Validation failed", parsed.error.issues);
  }

  const { dataUrl, base64, mimeType } = parsed.data;
  if (dataUrl) {
    const match = /^data:([^;]+);base64,(.+)$/i.exec(dataUrl);
    if (!match) {
      throw new AppError(400, "Invalid dataUrl format");
    }
    return {
      mimeType: match[1],
      buffer: Buffer.from(match[2], "base64"),
    };
  }

  if (base64 && mimeType) {
    return {
      mimeType,
      buffer: Buffer.from(base64, "base64"),
    };
  }

  throw new AppError(
    400,
    "Provide a binary image/* or video/* body, a dataUrl, or base64 with mimeType",
  );
}

/**
 * Lists all advertisements with optional displayTarget and active filters.
 */
export async function listAds(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = listAdsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const items = await getAds(parsedQuery.data);
    res.status(200).json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Uploads an image or video to Cloudinary and returns its URL and public ID.
 */
export async function uploadAd(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    let buffer: Buffer;
    let mimeType: string;

    if (Buffer.isBuffer(req.body)) {
      buffer = req.body;
      mimeType = req.headers["content-type"] ?? "";
    } else {
      const parsed = parseBase64Upload(req.body);
      buffer = parsed.buffer;
      mimeType = parsed.mimeType;
    }

    const uploaded = await uploadAdMedia(buffer, mimeType);
    res.status(201).json({
      success: true,
      data: uploaded,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Creates a new advertisement record.
 */
export async function postAd(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createAdBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createAdRecord(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates an existing advertisement record.
 */
export async function patchAd(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = adIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateAdBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateAdRecord(parsedParams.data.id, parsedBody.data);
    res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Toggles or sets an advertisement's active status.
 */
export async function patchAdStatus(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = adIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateAdStatusBodySchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateAdStatus(
      parsedParams.data.id,
      parsedBody.data.active,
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
 * Deletes an advertisement record and its Cloudinary media asset.
 */
export async function removeAd(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = adIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const deleted = await deleteAdRecord(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: deleted,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Lists all bottom screen text items with optional displayTarget and active filters.
 */
export async function listBottomTexts(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedQuery = listAdsQuerySchema.safeParse(req.query);
    if (!parsedQuery.success) {
      throw new AppError(400, "Validation failed", parsedQuery.error.issues);
    }

    const items = await getBottomTexts(parsedQuery.data);
    res.status(200).json({
      success: true,
      data: items,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Creates a new bottom screen text item.
 */
export async function postBottomText(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedBody = createBottomTextBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const created = await createBottomTextRecord(parsedBody.data);
    res.status(201).json({
      success: true,
      data: created,
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Updates an existing bottom screen text item.
 */
export async function patchBottomText(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = adIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const parsedBody = updateBottomTextBodySchema.safeParse(req.body);
    if (!parsedBody.success) {
      throw new AppError(400, "Validation failed", parsedBody.error.issues);
    }

    const updated = await updateBottomTextRecord(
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
 * Deletes a bottom screen text item.
 */
export async function removeBottomText(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const parsedParams = adIdParamSchema.safeParse(req.params);
    if (!parsedParams.success) {
      throw new AppError(400, "Validation failed", parsedParams.error.issues);
    }

    const deleted = await deleteBottomTextRecord(parsedParams.data.id);
    res.status(200).json({
      success: true,
      data: deleted,
    });
  } catch (error) {
    next(error);
  }
}
