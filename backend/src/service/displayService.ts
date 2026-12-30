import { getUaeOperationalDate } from "../config/uaeTime.js";
import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { Ad, AdBottomText } from "../models/adModel.js";
import type { FloorAssignment } from "../models/floorModel.js";
import type { Token, VisitType } from "../models/tokenModel.js";
import {
  findActiveAdsForFloor,
  findActiveAdsForTargets,
  findActiveBottomTextsForFloor,
  findActiveBottomTextsForTargets,
} from "../repositories/adRepository.js";
import {
  type PublicDoctorTvRow,
  type PublicReceptionTvRow,
  findPublicDoctorTvRows,
  findPublicReceptionTvRows,
} from "../repositories/displayRepository.js";
import { getOrCreateDisplaySettings } from "../repositories/displaySettingsRepository.js";
import { findActiveFloorsBySlug } from "../repositories/floorRepository.js";
import {
  createPatient,
  findPatientByNameAndPhone,
  incrementPatientVisit,
} from "../repositories/patientRepository.js";
import { isValidUaeMobile, normalizePhone } from "./patientService.js";
import { createNewKioskToken } from "./tokenService.js";

export interface PublicKioskDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  ads: Ad[];
  bottomTexts: AdBottomText[];
}

export interface CreatePublicKioskTokenInput {
  patientName: string;
  mobile: string;
  visitType?: VisitType;
}

export interface PublicKioskTokenResponse {
  token: Token;
}

/**
 * Returns public self-service kiosk configuration, offline message, and active kiosk ads.
 */
export async function getPublicKioskDisplay(): Promise<PublicKioskDisplayDto> {
  const [settings, kioskAds, bottomTexts] = await Promise.all([
    getOrCreateDisplaySettings(),
    findActiveAdsForTargets(["all", "kiosk"]),
    findActiveBottomTextsForTargets(["all", "kiosk"]),
  ]);

  return {
    displayEnabled: settings.kioskDisplayEnabled,
    offlineMessage: settings.kioskOfflineMessage,
    ads: kioskAds,
    bottomTexts,
  };
}

export interface PublicReceptionTvDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  rows: PublicReceptionTvRow[];
  ads: Ad[];
  bottomTexts: AdBottomText[];
}

export interface PublicDoctorTvDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  rows: PublicDoctorTvRow[];
  ads: Ad[];
  bottomTexts: AdBottomText[];
}

export interface PublicFloorDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  floor: string;
  rows: FloorAssignment[];
  ads: Ad[];
  bottomTexts: AdBottomText[];
}

function formatFloorSlugLabel(floorSlug: string): string {
  return decodeURIComponent(floorSlug)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
    .trim();
}

/**
 * Returns public Reception TV waiting-room display state, queue rows, and active ads.
 */
export async function getPublicReceptionTvDisplay(): Promise<PublicReceptionTvDisplayDto> {
  const settings = await getOrCreateDisplaySettings();
  const displayEnabled =
    settings.tvDisplayEnabled && settings.receptionTvEnabled;
  const today = getUaeOperationalDate();

  const [rows, receptionAds, bottomTexts] = await Promise.all([
    displayEnabled ? findPublicReceptionTvRows(today) : Promise.resolve([]),
    displayEnabled
      ? findActiveAdsForTargets(["all", "reception"])
      : Promise.resolve([]),
    displayEnabled
      ? findActiveBottomTextsForTargets(["all", "reception"])
      : Promise.resolve([]),
  ]);

  return {
    displayEnabled,
    offlineMessage: settings.tvOfflineMessage,
    rows,
    ads: receptionAds,
    bottomTexts,
  };
}

/**
 * Returns public Doctor TV waiting-room display state, queue rows, and active ads.
 */
export async function getPublicDoctorTvDisplay(): Promise<PublicDoctorTvDisplayDto> {
  const settings = await getOrCreateDisplaySettings();
  const displayEnabled = settings.tvDisplayEnabled && settings.doctorTvEnabled;
  const today = getUaeOperationalDate();

  const [rows, doctorAds, bottomTexts] = await Promise.all([
    displayEnabled ? findPublicDoctorTvRows(today) : Promise.resolve([]),
    displayEnabled
      ? findActiveAdsForTargets(["all", "doctor"])
      : Promise.resolve([]),
    displayEnabled
      ? findActiveBottomTextsForTargets(["all", "doctor"])
      : Promise.resolve([]),
  ]);

  return {
    displayEnabled,
    offlineMessage: settings.tvOfflineMessage,
    rows,
    ads: doctorAds,
    bottomTexts,
  };
}

/**
 * Returns public floor directory display state for a single floor slug.
 */
export async function getPublicFloorDisplay(
  floorSlug: string,
): Promise<PublicFloorDisplayDto> {
  const settings = await getOrCreateDisplaySettings();
  const displayEnabled = settings.tvDisplayEnabled;

  const [rows, floorAds, bottomTexts] = await Promise.all([
    displayEnabled ? findActiveFloorsBySlug(floorSlug) : Promise.resolve([]),
    displayEnabled ? findActiveAdsForFloor(floorSlug) : Promise.resolve([]),
    displayEnabled
      ? findActiveBottomTextsForFloor(floorSlug)
      : Promise.resolve([]),
  ]);

  const canonicalFloor = rows[0]?.floor ?? formatFloorSlugLabel(floorSlug);

  return {
    displayEnabled,
    offlineMessage: settings.tvOfflineMessage,
    floor: canonicalFloor,
    rows,
    ads: floorAds,
    bottomTexts,
  };
}

/**
 * Ensures the self-service kiosk display is currently enabled.
 */
async function assertKioskEnabled(): Promise<void> {
  const settings = await getOrCreateDisplaySettings();
  if (!settings.kioskDisplayEnabled) {
    throw new AppError(403, settings.kioskOfflineMessage);
  }
}

/**
 * Validates UAE (+971) mobile number, registers or updates patient visit count, and issues a kiosk token (`KS01`, ...).
 */
export async function createPublicKioskToken(
  input: CreatePublicKioskTokenInput,
): Promise<PublicKioskTokenResponse> {
  await assertKioskEnabled();

  const visitType: VisitType = input.visitType ?? "Walk-in";
  const trimmedName = input.patientName.trim();

  if (!isValidUaeMobile(input.mobile)) {
    throw new AppError(
      400,
      "Please enter a valid UAE mobile number starting with +971.",
    );
  }

  const normalizedMobile = normalizePhone(input.mobile);

  let patient = await findPatientByNameAndPhone(trimmedName, normalizedMobile);

  if (patient) {
    await incrementPatientVisit(patient.id);
    broadcastEvent("patients:updated", {
      action: "visit_incremented",
      patientId: patient.id,
    });
  } else {
    patient = await createPatient({
      patientName: trimmedName,
      phone: normalizedMobile,
      visitCount: 1,
    });
    broadcastEvent("patients:updated", {
      action: "registered",
      patientId: patient.id,
    });
  }

  const token = await createNewKioskToken({
    patientName: trimmedName,
    comments: normalizedMobile,
    visitType,
    patientId: patient.id,
  });

  return { token };
}
