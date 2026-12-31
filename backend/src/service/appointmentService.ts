import { getUaeOperationalDate } from "../config/uaeTime.js";
import { broadcastEvent } from "../config/websocket.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import type { Appointment } from "../models/appointmentModel.js";
import {
  createAppointmentRecord,
  findActiveAppointmentByPhoneAndDate,
  findActiveAppointmentForSlot,
  findActiveAppointmentsByDoctorAndDate,
  findAppointmentById,
  findAppointmentsWithDoctor,
  updateAppointmentStatusById,
} from "../repositories/appointmentRepository.js";
import { findDoctorById } from "../repositories/doctorRepository.js";
import {
  createPatient,
  findPatientByNameAndPhone,
} from "../repositories/patientRepository.js";
import { formatDoctorFullName } from "./doctorService.js";
import { isValidUaeMobile, normalizePhone } from "./patientService.js";
import {
  buildDoctorSlotGrid,
  generateSlotTimes,
  type DoctorSlotDto,
} from "./slotService.js";

export interface CreateAppointmentInput {
  doctorId: string;
  patientName: string;
  mobile: string;
  slotDate: string;
  slotTime: string;
}

export interface AppointmentDto extends Appointment {
  doctorName: string;
  doctorSpecialty: string;
  doctorRoom: string;
}

/**
 * Returns a doctor's daily slot grid (Booked vs Available) for a given date.
 */
export async function getDoctorSlotsForDate(
  doctorId: string,
  slotDate?: string,
): Promise<{ doctorId: string; slotDate: string; slots: DoctorSlotDto[] }> {
  const doctor = await findDoctorById(doctorId);
  if (!doctor) {
    throw new AppError(404, `Doctor not found: ${doctorId}`);
  }
  if (!doctor.appointmentEnabled) {
    throw new AppError(
      400,
      `Doctor ${formatDoctorFullName(doctor)} does not have appointments enabled.`,
    );
  }

  const targetDate = slotDate?.trim() || getUaeOperationalDate();
  const activeAppointments = await findActiveAppointmentsByDoctorAndDate(
    doctorId,
    targetDate,
  );

  return {
    doctorId,
    slotDate: targetDate,
    slots: buildDoctorSlotGrid(
      doctor.shiftHours,
      doctor.slotDurationMinutes,
      activeAppointments,
    ),
  };
}

/**
 * Books a new appointment for a doctor, date, and slot time (Receptionist flow).
 */
export async function createAppointment(
  input: CreateAppointmentInput,
): Promise<AppointmentDto> {
  const patientName = input.patientName.trim();
  if (!patientName) {
    throw new AppError(400, "Patient name is required.");
  }
  if (!isValidUaeMobile(input.mobile)) {
    throw new AppError(
      400,
      "Please enter a valid UAE mobile number starting with +971.",
    );
  }

  const today = getUaeOperationalDate();
  if (input.slotDate < today) {
    throw new AppError(400, "Cannot book an appointment in the past.");
  }

  const doctor = await findDoctorById(input.doctorId);
  if (!doctor) {
    throw new AppError(404, `Doctor not found: ${input.doctorId}`);
  }
  if (!doctor.appointmentEnabled) {
    throw new AppError(
      400,
      `Doctor ${formatDoctorFullName(doctor)} does not have appointments enabled.`,
    );
  }

  const validSlots = generateSlotTimes(
    doctor.shiftHours,
    doctor.slotDurationMinutes,
  );
  if (!validSlots.includes(input.slotTime)) {
    throw new AppError(
      400,
      `Selected slot ${input.slotTime} is not valid for ${formatDoctorFullName(doctor)}.`,
    );
  }

  const existingSlot = await findActiveAppointmentForSlot(
    input.doctorId,
    input.slotDate,
    input.slotTime,
  );
  if (existingSlot) {
    throw new AppError(
      409,
      `Slot ${input.slotTime} on ${input.slotDate} is already booked.`,
    );
  }

  const normalizedMobile = normalizePhone(input.mobile);
  const existingPhoneAppt = await findActiveAppointmentByPhoneAndDate(
    normalizedMobile,
    input.slotDate,
  );
  if (existingPhoneAppt) {
    throw new AppError(
      409,
      `An active appointment already exists for ${normalizedMobile} on ${input.slotDate} (${existingPhoneAppt.slotTime}).`,
    );
  }

  let patient = await findPatientByNameAndPhone(patientName, normalizedMobile);
  if (!patient) {
    patient = await createPatient({
      patientName,
      phone: normalizedMobile,
      visitCount: 0,
    });
    broadcastEvent("patients:updated", {
      action: "registered",
      patientId: patient.id,
    });
  }

  const created = await createAppointmentRecord({
    doctorId: doctor.id,
    patientId: patient.id,
    patientName,
    phone: normalizedMobile,
    slotDate: input.slotDate,
    slotTime: input.slotTime,
    status: "Booked",
    tokenId: null,
  });

  broadcastEvent("appointments:updated", {
    action: "created",
    appointmentId: created.id,
    doctorId: doctor.id,
    slotDate: created.slotDate,
  });

  return {
    ...created,
    doctorName: formatDoctorFullName(doctor),
    doctorSpecialty: doctor.specialty,
    doctorRoom: doctor.room,
  };
}

/**
 * Lists appointments filtered by date and optional doctorId.
 */
export async function listAppointments(filters: {
  slotDate?: string;
  doctorId?: string;
}): Promise<AppointmentDto[]> {
  const rows = await findAppointmentsWithDoctor({
    slotDate: filters.slotDate?.trim() || getUaeOperationalDate(),
    doctorId: filters.doctorId,
  });

  return rows.map((row) => ({
    ...row.appointment,
    doctorName: formatDoctorFullName({
      firstName: row.doctorFirstName,
      lastName: row.doctorLastName,
    }),
    doctorSpecialty: row.doctorSpecialty,
    doctorRoom: row.doctorRoom,
  }));
}

/**
 * Cancels a Booked appointment so its slot becomes available again.
 */
export async function cancelAppointment(id: string): Promise<Appointment> {
  const existing = await findAppointmentById(id);
  if (!existing) {
    throw new AppError(404, `Appointment not found: ${id}`);
  }
  if (existing.status === "Checked-In") {
    throw new AppError(
      409,
      "Cannot cancel an appointment that is already checked in.",
    );
  }
  if (existing.status === "Cancelled") {
    throw new AppError(400, "Appointment is already cancelled.");
  }

  const updated = await updateAppointmentStatusById(id, "Cancelled");
  if (!updated) {
    throw new AppError(404, `Appointment not found: ${id}`);
  }

  broadcastEvent("appointments:updated", {
    action: "cancelled",
    appointmentId: updated.id,
    doctorId: updated.doctorId,
    slotDate: updated.slotDate,
  });

  return updated;
}
