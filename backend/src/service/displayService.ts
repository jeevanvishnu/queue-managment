import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { Ad, AdBottomText } from "../models/adModel.js";
import type { Token, VisitType } from "../models/tokenModel.js";
import {
  findActiveAdsForTargets,
  findActiveBottomTextsForTargets,
} from "../repositories/adRepository.js";
import {
  type PublicDoctorTvRow,
  type PublicReceptionTvRow,
  findPublicDoctorTvRows,
  findPublicReceptionTvRows,
} from "../repositories/displayRepository.js";
import { getOrCreateDisplaySettings } from "../repositories/displaySettingsRepository.js";
import {
  createPatient,
  findPatientByNameAndPhone,
  incrementPatientVisit,
} from "../repositories/patientRepository.js";
import { issueKioskOtp, normalizePhone, verifyKioskOtp } from "./otpService.js";
import { createNewKioskToken } from "./tokenService.js";

export interface PublicKioskDisplayDto {
  displayEnabled: boolean;
  offlineMessage: string;
  ads: Ad[];
  bottomTexts: AdBottomText[];
}

export interface CreatePublicKioskTokenInput {
  patientName: string;
  mobile?: string | null;
  visitType?: VisitType;
}

export interface VerifyPublicKioskOtpInput {
  patientName: string;
  mobile: string;
  visitType?: VisitType;
  otp: string;
}

export type PublicKioskTokenResponse =
  | {
      requiresOtp: true;
      otp: string;
      expiresInSeconds: number;
    }
  | {
      requiresOtp: false;
      token: Token;
    };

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

/**
 * Returns public Reception TV waiting-room display state, queue rows, and active ads.
 */
export async function getPublicReceptionTvDisplay(): Promise<PublicReceptionTvDisplayDto> {
  const settings = await getOrCreateDisplaySettings();
  const displayEnabled =
    settings.tvDisplayEnabled && settings.receptionTvEnabled;

  const [rows, receptionAds, bottomTexts] = await Promise.all([
    displayEnabled ? findPublicReceptionTvRows() : Promise.resolve([]),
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

  const [rows, doctorAds, bottomTexts] = await Promise.all([
    displayEnabled ? findPublicDoctorTvRows() : Promise.resolve([]),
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
 * Ensures the self-service kiosk display is currently enabled.
 */
async function assertKioskEnabled(): Promise<void> {
  const settings = await getOrCreateDisplaySettings();
  if (!settings.kioskDisplayEnabled) {
    throw new AppError(403, settings.kioskOfflineMessage);
  }
}

/**
 * Issues a public self-service kiosk token (`KS01`, ...) or sends a 4-digit OTP for first-time mobile entries.
 */
export async function createPublicKioskToken(
  input: CreatePublicKioskTokenInput,
): Promise<PublicKioskTokenResponse> {
  await assertKioskEnabled();

  const visitType: VisitType = input.visitType ?? "Walk-in";
  const trimmedName = input.patientName.trim();
  const normalizedMobile = input.mobile?.trim()
    ? normalizePhone(input.mobile)
    : null;

  if (!normalizedMobile) {
    const token = await createNewKioskToken({
      patientName: trimmedName,
      comments: null,
      visitType,
    });
    return { requiresOtp: false, token };
  }

  const existingPatient = await findPatientByNameAndPhone(
    trimmedName,
    normalizedMobile,
  );

  if (existingPatient) {
    await incrementPatientVisit(existingPatient.id);
    broadcastEvent("patients:updated", {
      action: "visit_incremented",
      patientId: existingPatient.id,
    });

    const token = await createNewKioskToken({
      patientName: trimmedName,
      comments: normalizedMobile,
      visitType,
      patientId: existingPatient.id,
    });
    return { requiresOtp: false, token };
  }

  const otpResult = await issueKioskOtp(trimmedName, normalizedMobile);
  return {
    requiresOtp: true,
    otp: otpResult.otp,
    expiresInSeconds: otpResult.expiresInSeconds,
  };
}

/**
 * Verifies a 4-digit kiosk OTP, registers the patient, and issues a `KS` token.
 */
export async function verifyPublicKioskTokenOtp(
  input: VerifyPublicKioskOtpInput,
): Promise<PublicKioskTokenResponse> {
  await assertKioskEnabled();

  const visitType: VisitType = input.visitType ?? "Walk-in";
  const trimmedName = input.patientName.trim();
  const normalizedMobile = normalizePhone(input.mobile);

  await verifyKioskOtp(trimmedName, normalizedMobile, input.otp);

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

  return { requiresOtp: false, token };
}
