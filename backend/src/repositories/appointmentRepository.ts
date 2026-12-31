import { and, asc, eq, inArray, ne, type SQL } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import {
  appointments,
  type Appointment,
  type AppointmentStatus,
  type NewAppointment,
} from "../models/appointmentModel.js";
import { doctors, type Doctor } from "../models/doctorModel.js";

export interface AppointmentWithDoctorRow {
  appointment: Appointment;
  doctorFirstName: string;
  doctorLastName: string;
  doctorSpecialty: string;
  doctorRoom: string;
}

/**
 * Inserts a new appointment record.
 */
export async function createAppointmentRecord(
  input: NewAppointment,
): Promise<Appointment> {
  const db = getDatabase();
  const [created] = await db.insert(appointments).values(input).returning();
  return created;
}

/**
 * Finds an appointment by ID.
 */
export async function findAppointmentById(
  id: string,
): Promise<Appointment | null> {
  const db = getDatabase();
  const [row] = await db
    .select()
    .from(appointments)
    .where(eq(appointments.id, id))
    .limit(1);
  return row ?? null;
}

/**
 * Finds an active (Booked or Checked-In) appointment for a doctor, date, and slot time.
 */
export async function findActiveAppointmentForSlot(
  doctorId: string,
  slotDate: string,
  slotTime: string,
): Promise<Appointment | null> {
  const db = getDatabase();
  const [row] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.slotDate, slotDate),
        eq(appointments.slotTime, slotTime),
        inArray(appointments.status, ["Booked", "Checked-In"]),
      ),
    )
    .limit(1);
  return row ?? null;
}

/**
 * Finds an active (Booked or Checked-In) appointment for a mobile number on a given date.
 */
export async function findActiveAppointmentByPhoneAndDate(
  phone: string,
  slotDate: string,
): Promise<Appointment | null> {
  const db = getDatabase();
  const [row] = await db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.phone, phone),
        eq(appointments.slotDate, slotDate),
        inArray(appointments.status, ["Booked", "Checked-In"]),
      ),
    )
    .limit(1);
  return row ?? null;
}

/**
 * Lists active (Booked or Checked-In) appointments for a doctor on a given date.
 */
export async function findActiveAppointmentsByDoctorAndDate(
  doctorId: string,
  slotDate: string,
): Promise<Appointment[]> {
  const db = getDatabase();
  return db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.doctorId, doctorId),
        eq(appointments.slotDate, slotDate),
        inArray(appointments.status, ["Booked", "Checked-In"]),
      ),
    )
    .orderBy(asc(appointments.slotTime));
}

/**
 * Lists active (Booked or Checked-In) appointments for multiple doctors on a given date.
 */
export async function findActiveAppointmentsForDate(
  slotDate: string,
): Promise<Appointment[]> {
  const db = getDatabase();
  return db
    .select()
    .from(appointments)
    .where(
      and(
        eq(appointments.slotDate, slotDate),
        inArray(appointments.status, ["Booked", "Checked-In"]),
      ),
    )
    .orderBy(asc(appointments.slotTime));
}

/**
 * Lists appointments with doctor metadata, filtered optionally by slotDate and doctorId.
 */
export async function findAppointmentsWithDoctor(filters: {
  slotDate?: string;
  doctorId?: string;
}): Promise<AppointmentWithDoctorRow[]> {
  const db = getDatabase();
  const conditions: SQL[] = [];

  if (filters.slotDate) {
    conditions.push(eq(appointments.slotDate, filters.slotDate));
  }
  if (filters.doctorId) {
    conditions.push(eq(appointments.doctorId, filters.doctorId));
  }

  const rows = await db
    .select({
      appointment: appointments,
      doctorFirstName: doctors.firstName,
      doctorLastName: doctors.lastName,
      doctorSpecialty: doctors.specialty,
      doctorRoom: doctors.room,
    })
    .from(appointments)
    .innerJoin(doctors, eq(appointments.doctorId, doctors.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(appointments.slotDate), asc(appointments.slotTime));

  return rows;
}

/**
 * Updates an appointment's status and optional tokenId.
 */
export async function updateAppointmentStatusById(
  id: string,
  status: AppointmentStatus,
  tokenId?: string | null,
): Promise<Appointment | null> {
  const db = getDatabase();
  const [updated] = await db
    .update(appointments)
    .set({
      status,
      ...(tokenId !== undefined ? { tokenId } : {}),
      updatedAt: new Date(),
    })
    .where(eq(appointments.id, id))
    .returning();
  return updated ?? null;
}

/**
 * Lists all active (non-Offline) doctors that have appointmentEnabled = true.
 */
export async function findAppointmentEnabledDoctors(): Promise<Doctor[]> {
  const db = getDatabase();
  return db
    .select()
    .from(doctors)
    .where(
      and(
        eq(doctors.appointmentEnabled, true),
        ne(doctors.status, "Offline"),
      ),
    )
    .orderBy(asc(doctors.firstName), asc(doctors.lastName));
}
