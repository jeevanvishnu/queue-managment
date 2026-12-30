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
import {
  findActiveAppointmentForSlot,
  findActiveAppointmentsForDate,
  findAppointmentEnabledDoctors,
  updateAppointmentStatusById,
} from "../repositories/appointmentRepository.js";
import { findDoctorById } from "../repositories/doctorRepository.js";
import { formatDoctorFullName } from "./doctorService.js";
import { isValidUaeMobile, normalizePhone } from "./patientService.js";
import { buildDoctorSlotGrid, type DoctorSlotDto } from "./slotService.js";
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

export interface KioskAppointmentDoctorDto {
  id: string;
  name: string;
  specialty: string;
  room: string;
  shiftHours: string;
  slotDurationMinutes: number;
  status: string;
  slots: DoctorSlotDto[];
}

export interface VerifyKioskAppointmentInput {
  doctorId: string;
  slotTime: string;
  mobile: string;
}

/**
 * Returns today's appointment-enabled active doctors and their slot grid (Booked vs Available, no PII) for the Kiosk.
 */
export async function getPublicKioskAppointmentDoctors(): Promise<{
  slotDate: string;
  doctors: KioskAppointmentDoctorDto[];
}> {
  await assertKioskEnabled();

  const today = getUaeOperationalDate();
  const [doctors, activeAppointments] = await Promise.all([
    findAppointmentEnabledDoctors(),
    findActiveAppointmentsForDate(today),
  ]);

  const appointmentsByDoctor = new Map<string, typeof activeAppointments>();
  for (const appt of activeAppointments) {
    const list = appointmentsByDoctor.get(appt.doctorId) ?? [];
    list.push(appt);
    appointmentsByDoctor.set(appt.doctorId, list);
  }

  return {
    slotDate: today,
    doctors: doctors.map((doctor) => ({
      id: doctor.id,
      name: formatDoctorFullName(doctor),
      specialty: doctor.specialty,
      room: doctor.room,
      shiftHours: doctor.shiftHours,
      slotDurationMinutes: doctor.slotDurationMinutes,
      status: doctor.status,
      slots: buildDoctorSlotGrid(
        doctor.shiftHours,
        doctor.slotDurationMinutes,
        appointmentsByDoctor.get(doctor.id) ?? [],
      ),
    })),
  };
}

/**
 * Verifies a patient's booked appointment for today at the Kiosk and generates a Reception token (`KS01`, ...).
 */
export async function verifyPublicKioskAppointment(
  input: VerifyKioskAppointmentInput,
): Promise<PublicKioskTokenResponse> {
  await assertKioskEnabled();

  if (!isValidUaeMobile(input.mobile)) {
    throw new AppError(
      400,
      "Please enter a valid UAE mobile number starting with +971.",
    );
  }

  const doctor = await findDoctorById(input.doctorId);
  if (!doctor || !doctor.appointmentEnabled) {
    throw new AppError(
      404,
      "Selected doctor is not available for appointments.",
    );
  }

  const today = getUaeOperationalDate();
  const normalizedMobile = normalizePhone(input.mobile);
  const appointment = await findActiveAppointmentForSlot(
    input.doctorId,
    today,
    input.slotTime,
  );

  if (!appointment) {
    throw new AppError(
      404,
      "No booked appointment found for the selected doctor and time slot.",
    );
  }

  if (appointment.status === "Checked-In") {
    throw new AppError(
      409,
      "This appointment is already checked in. Please check with Reception.",
    );
  }

  if (normalizePhone(appointment.phone) !== normalizedMobile) {
    throw new AppError(
      400,
      "Mobile number does not match the booked appointment for this slot.",
    );
  }

  let patientId = appointment.patientId;
  if (patientId) {
    await incrementPatientVisit(patientId);
    broadcastEvent("patients:updated", {
      action: "visit_incremented",
      patientId,
    });
  } else {
    const patient = await createPatient({
      patientName: appointment.patientName,
      phone: normalizedMobile,
      visitCount: 1,
    });
    patientId = patient.id;
    broadcastEvent("patients:updated", {
      action: "registered",
      patientId,
    });
  }

  const token = await createNewKioskToken({
    patientName: appointment.patientName,
    comments: `${normalizedMobile} • ${formatDoctorFullName(doctor)} (${appointment.slotTime})`,
    visitType: "Appointment",
    slotDate: appointment.slotDate,
    slotTime: appointment.slotTime,
    patientId,
    doctorId: doctor.id,
  });

  await updateAppointmentStatusById(appointment.id, "Checked-In", token.id);

  broadcastEvent("appointments:updated", {
    action: "checked_in",
    appointmentId: appointment.id,
    doctorId: doctor.id,
    slotDate: appointment.slotDate,
  });

  return { token };
}
