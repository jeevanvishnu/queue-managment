import {
  type CloudinaryUploadResult,
  deleteMediaFromCloudinary,
  uploadMediaToCloudinary,
} from "../config/cloudinary.js";
import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type {
  Ad,
  AdBottomText,
  AdDisplayTarget,
  AdMediaType,
} from "../models/adModel.js";
import {
  type FindAdsFilters,
  createAd,
  createBottomText,
  deleteAdById,
  deleteBottomTextById,
  findAdById,
  findAds,
  findBottomTextById,
  findBottomTexts,
  updateAdById,
  updateBottomTextById,
} from "../repositories/adRepository.js";

const MAX_AD_MEDIA_BYTES = 100 * 1024 * 1024;

export interface CreateAdInput {
  title: string;
  mediaType: AdMediaType;
  cloudinaryPublicId: string;
  cloudinaryUrl: string;
  durationSec?: number;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateAdInput {
  title?: string;
  mediaType?: AdMediaType;
  cloudinaryPublicId?: string;
  cloudinaryUrl?: string;
  durationSec?: number;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface CreateBottomTextInput {
  text: string;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

export interface UpdateBottomTextInput {
  text?: string;
  displayTarget?: AdDisplayTarget;
  targetFloor?: string | null;
  active?: boolean;
  sortOrder?: number;
}

function normalizeCreateTargetFloor(
  displayTarget: AdDisplayTarget,
  targetFloor?: string | null,
): string | null {
  if (displayTarget !== "floor") {
    return null;
  }
  const trimmed = targetFloor?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function resolveUpdateTargetFloor(
  nextDisplayTarget: AdDisplayTarget | undefined,
  existingDisplayTarget: AdDisplayTarget,
  targetFloor: string | null | undefined,
): string | null | undefined {
  const effectiveTarget = nextDisplayTarget ?? existingDisplayTarget;
  if (effectiveTarget !== "floor") {
    return null;
  }
  if (targetFloor === undefined) {
    return undefined;
  }
  const trimmed = targetFloor?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

function resolveMediaTypeFromMime(mimeType: string): AdMediaType {
  const normalized = mimeType.toLowerCase().split(";")[0].trim();
  if (normalized.startsWith("image/")) {
    return "image";
  }
  if (normalized.startsWith("video/")) {
    return "video";
  }
  throw new AppError(
    400,
    "Unsupported media type. Only image/* and video/* files are allowed",
  );
}

/**
 * Lists advertisements with optional displayTarget and active filters.
 */
export async function getAds(filters: FindAdsFilters = {}): Promise<Ad[]> {
  return findAds(filters);
}

/**
 * Validates and uploads an image or video buffer to Cloudinary.
 */
export async function uploadAdMedia(
  buffer: Buffer,
  mimeType: string,
): Promise<CloudinaryUploadResult> {
  if (!buffer || buffer.length === 0) {
    throw new AppError(400, "Media file is empty");
  }

  if (buffer.length > MAX_AD_MEDIA_BYTES) {
    throw new AppError(400, "Media file exceeds 100 MB limit");
  }

  const mediaType = resolveMediaTypeFromMime(mimeType);
  return uploadMediaToCloudinary(buffer, mimeType, mediaType);
}

/**
 * Creates a new advertisement and broadcasts an ads:updated WebSocket event.
 */
export async function createAdRecord(input: CreateAdInput): Promise<Ad> {
  const displayTarget = input.displayTarget ?? "all";
  const created = await createAd({
    title: input.title,
    mediaType: input.mediaType,
    cloudinaryPublicId: input.cloudinaryPublicId,
    cloudinaryUrl: input.cloudinaryUrl,
    durationSec: input.durationSec ?? 10,
    displayTarget,
    targetFloor: normalizeCreateTargetFloor(displayTarget, input.targetFloor),
    active: input.active ?? true,
    sortOrder: input.sortOrder ?? 0,
  });

  broadcastEvent("ads:updated", { action: "created", adId: created.id });
  return created;
}

/**
 * Updates an advertisement; destroys the previous Cloudinary asset if replaced.
 */
export async function updateAdRecord(
  id: string,
  input: UpdateAdInput,
): Promise<Ad> {
  const existing = await findAdById(id);
  if (!existing) {
    throw new AppError(404, "Advertisement not found");
  }

  const nextTargetFloor = resolveUpdateTargetFloor(
    input.displayTarget,
    existing.displayTarget,
    input.targetFloor,
  );

  const patch: UpdateAdInput = { ...input };
  if (nextTargetFloor !== undefined) {
    patch.targetFloor = nextTargetFloor;
  }

  const updated = await updateAdById(id, patch);
  if (!updated) {
    throw new AppError(404, "Advertisement not found");
  }

  if (
    input.cloudinaryPublicId &&
    input.cloudinaryPublicId !== existing.cloudinaryPublicId
  ) {
    await deleteMediaFromCloudinary(
      existing.cloudinaryPublicId,
      existing.mediaType,
    );
  }

  broadcastEvent("ads:updated", { action: "updated", adId: updated.id });
  return updated;
}

/**
 * Sets or toggles an advertisement's active status and broadcasts ads:updated.
 */
export async function updateAdStatus(
  id: string,
  active?: boolean,
): Promise<Ad> {
  const existing = await findAdById(id);
  if (!existing) {
    throw new AppError(404, "Advertisement not found");
  }

  const nextActive = active !== undefined ? active : !existing.active;
  const updated = await updateAdById(id, { active: nextActive });
  if (!updated) {
    throw new AppError(404, "Advertisement not found");
  }

  broadcastEvent("ads:updated", {
    action: "status_changed",
    adId: updated.id,
  });
  return updated;
}

/**
 * Deletes an advertisement from the database and Cloudinary, then broadcasts ads:updated.
 */
export async function deleteAdRecord(id: string): Promise<Ad> {
  const existing = await findAdById(id);
  if (!existing) {
    throw new AppError(404, "Advertisement not found");
  }

  await deleteMediaFromCloudinary(
    existing.cloudinaryPublicId,
    existing.mediaType,
  );

  const deleted = await deleteAdById(id);
  if (!deleted) {
    throw new AppError(404, "Advertisement not found");
  }

  broadcastEvent("ads:updated", { action: "deleted", adId: deleted.id });
  return deleted;
}

/**
 * Lists bottom screen text items with optional displayTarget and active filters.
 */
export async function getBottomTexts(
  filters: FindAdsFilters = {},
): Promise<AdBottomText[]> {
  return findBottomTexts(filters);
}

/**
 * Creates a new bottom screen text item and broadcasts ads:updated.
 */
export async function createBottomTextRecord(
  input: CreateBottomTextInput,
): Promise<AdBottomText> {
  const displayTarget = input.displayTarget ?? "all";
  const created = await createBottomText({
    text: input.text,
    displayTarget,
    targetFloor: normalizeCreateTargetFloor(displayTarget, input.targetFloor),
    active: input.active ?? true,
    sortOrder: input.sortOrder ?? 0,
  });

  broadcastEvent("ads:updated", {
    action: "created",
    adId: created.id,
  });
  return created;
}

/**
 * Updates an existing bottom screen text item and broadcasts ads:updated.
 */
export async function updateBottomTextRecord(
  id: string,
  input: UpdateBottomTextInput,
): Promise<AdBottomText> {
  const existing = await findBottomTextById(id);
  if (!existing) {
    throw new AppError(404, "Bottom screen text not found");
  }

  const nextTargetFloor = resolveUpdateTargetFloor(
    input.displayTarget,
    existing.displayTarget,
    input.targetFloor,
  );

  const patch: UpdateBottomTextInput = { ...input };
  if (nextTargetFloor !== undefined) {
    patch.targetFloor = nextTargetFloor;
  }

  const updated = await updateBottomTextById(id, patch);
  if (!updated) {
    throw new AppError(404, "Bottom screen text not found");
  }

  broadcastEvent("ads:updated", {
    action: "updated",
    adId: updated.id,
  });
  return updated;
}

/**
 * Deletes a bottom screen text item and broadcasts ads:updated.
 */
export async function deleteBottomTextRecord(
  id: string,
): Promise<AdBottomText> {
  const deleted = await deleteBottomTextById(id);
  if (!deleted) {
    throw new AppError(404, "Bottom screen text not found");
  }

  broadcastEvent("ads:updated", {
    action: "deleted",
    adId: deleted.id,
  });
  return deleted;
}
