import { AppError } from "../middlewares/errorMiddleware.js";
import type { Ad } from "../models/adModel.js";
import type { DisplaySettings } from "../models/displaySettingsModel.js";
import type { Token, VisitType } from "../models/tokenModel.js";
import { findActiveAdsForTargets } from "../repositories/adRepository.js";
import {
  type PublicDoctorTvRow,
  type PublicReceptionTvRow,
  findPublicDoctorTvRows,
  findPublicReceptionTvRows,
} from "../repositories/displayRepository.js";
import { getOrCreateDisplaySettings } from "../repositories/displaySettingsRepository.js";
import { createNewReceptionToken } from "./tokenService.js";

export interface PublicKioskDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  ads: Ad[];
}

export interface CreatePublicKioskTokenInput {
  patientName: string;
  mobile?: string | null;
  visitType?: VisitType;
}

/**
 * Returns public self-service kiosk configuration, offline message, and active kiosk ads.
 */
export async function getPublicKioskDisplay(): Promise<PublicKioskDisplayDto> {
  const [settings, kioskAds] = await Promise.all([
    getOrCreateDisplaySettings(),
    findActiveAdsForTargets(["all", "kiosk"]),
  ]);

  return {
    displayEnabled: settings.kioskDisplayEnabled,
    offlineMessage: settings.kioskOfflineMessage,
    ads: kioskAds,
  };
}

export interface PublicReceptionTvDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  rows: PublicReceptionTvRow[];
  ads: Ad[];
}

export interface PublicDoctorTvDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  rows: PublicDoctorTvRow[];
  ads: Ad[];
}

/**
 * Returns public Reception TV waiting-room display state, queue rows, and active ads.
 */
export async function getPublicReceptionTvDisplay(): Promise<PublicReceptionTvDisplayDto> {
  const settings = await getOrCreateDisplaySettings();
  const displayEnabled =
    settings.tvDisplayEnabled && settings.receptionTvEnabled;

  const [rows, receptionAds] = await Promise.all([
    displayEnabled ? findPublicReceptionTvRows() : Promise.resolve([]),
    displayEnabled
      ? findActiveAdsForTargets(["all", "reception"])
      : Promise.resolve([]),
  ]);

  return {
    displayEnabled,
    offlineMessage: settings.tvOfflineMessage,
    rows,
    ads: receptionAds,
  };
}

/**
 * Returns public Doctor TV waiting-room display state, queue rows, and active ads.
 */
export async function getPublicDoctorTvDisplay(): Promise<PublicDoctorTvDisplayDto> {
  const settings = await getOrCreateDisplaySettings();
  const displayEnabled = settings.tvDisplayEnabled && settings.doctorTvEnabled;

  const [rows, doctorAds] = await Promise.all([
    displayEnabled ? findPublicDoctorTvRows() : Promise.resolve([]),
    displayEnabled
      ? findActiveAdsForTargets(["all", "doctor"])
      : Promise.resolve([]),
  ]);

  return {
    displayEnabled,
    offlineMessage: settings.tvOfflineMessage,
    rows,
    ads: doctorAds,
  };
}

/**
 * Issues a public self-service reception token when the kiosk display is enabled.
 */
export async function createPublicKioskToken(
  input: CreatePublicKioskTokenInput,
): Promise<Token> {
  const settings = await getOrCreateDisplaySettings();

  if (!settings.kioskDisplayEnabled) {
    throw new AppError(403, settings.kioskOfflineMessage);
  }

  const visitType: VisitType = input.visitType ?? "Walk-in";

  return createNewReceptionToken({
    patientName: input.patientName,
    comments: input.mobile ?? null,
    visitType,
  });
}
