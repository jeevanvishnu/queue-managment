import crypto from "node:crypto";
import logger from "./logger.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { AdMediaType } from "../models/adModel.js";

interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export interface CloudinaryUploadResult {
  cloudinaryUrl: string;
  cloudinaryPublicId: string;
  mediaType: AdMediaType;
}

interface CloudinaryUploadApiResponse {
  secure_url?: string;
  public_id?: string;
  error?: { message?: string };
}

interface CloudinaryDestroyApiResponse {
  result?: string;
  error?: { message?: string };
}

function getCloudinaryConfig(): CloudinaryConfig {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new AppError(
      500,
      "Cloudinary environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are not configured",
    );
  }

  return { cloudName, apiKey, apiSecret };
}

function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string,
): string {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto
    .createHash("sha1")
    .update(`${sorted}${apiSecret}`)
    .digest("hex");
}

/**
 * Uploads an image or video buffer to Cloudinary using the REST API without external SDKs.
 */
export async function uploadMediaToCloudinary(
  buffer: Buffer,
  mimeType: string,
  mediaType: AdMediaType,
): Promise<CloudinaryUploadResult> {
  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const folder = "clinicflow/ads";
  const signature = signCloudinaryParams({ folder, timestamp }, apiSecret);

  const form = new FormData();
  const ext = mimeType.split("/")[1]?.split(";")[0] ?? "bin";
  const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
  form.append("file", blob, `ad-${timestamp}.${ext}`);
  form.append("folder", folder);
  form.append("timestamp", timestamp);
  form.append("api_key", apiKey);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${mediaType}/upload`,
    {
      method: "POST",
      body: form,
    },
  );

  const body = (await response.json()) as CloudinaryUploadApiResponse;
  if (!response.ok || !body.secure_url || !body.public_id) {
    throw new AppError(
      502,
      body.error?.message ?? "Failed to upload media to Cloudinary",
    );
  }

  return {
    cloudinaryUrl: body.secure_url,
    cloudinaryPublicId: body.public_id,
    mediaType,
  };
}

/**
 * Deletes an image or video asset from Cloudinary by public ID.
 */
export async function deleteMediaFromCloudinary(
  publicId: string,
  mediaType: AdMediaType,
): Promise<void> {
  if (!publicId) {
    return;
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const signature = signCloudinaryParams(
    { public_id: publicId, timestamp },
    apiSecret,
  );

  const form = new FormData();
  form.append("public_id", publicId);
  form.append("timestamp", timestamp);
  form.append("api_key", apiKey);
  form.append("signature", signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/${mediaType}/destroy`,
    {
      method: "POST",
      body: form,
    },
  );

  if (!response.ok) {
    const body = (await response.json()) as CloudinaryDestroyApiResponse;
    logger.warn(
      `Cloudinary destroy failed for ${publicId}: ${body.error?.message ?? response.statusText}`,
    );
  }
}
