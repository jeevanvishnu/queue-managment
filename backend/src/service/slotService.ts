import type { Appointment } from "../models/appointmentModel.js";

export interface DoctorSlotDto {
  slotTime: string;
  isBooked: boolean;
  status: "Available" | "Booked" | "Checked-In";
}

const DEFAULT_START_MINUTES = 9 * 60;
const DEFAULT_END_MINUTES = 17 * 60;
const VALID_SLOT_DURATIONS = new Set([15, 20, 30, 60]);

function parseTimeTokenToMinutes(token: string): number | null {
  const trimmed = token.trim();
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i.exec(trimmed);
  if (!match) {
    return null;
  }

  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();

  if (Number.isNaN(hours) || Number.isNaN(minutes) || minutes < 0 || minutes > 59) {
    return null;
  }

  if (meridiem) {
    if (hours < 1 || hours > 12) {
      return null;
    }
    if (meridiem === "PM" && hours !== 12) {
      hours += 12;
    } else if (meridiem === "AM" && hours === 12) {
      hours = 0;
    }
  } else if (hours < 0 || hours > 23) {
    return null;
  }

  return hours * 60 + minutes;
}

/**
 * Parses a doctor's shiftHours string (e.g. "08:30 – 16:30" or "09:00 AM - 05:00 PM")
 * into start/end minutes from midnight. Falls back to 09:00 - 17:00 if unparseable.
 */
export function parseShiftHoursWindow(shiftHours: string): {
  startMinutes: number;
  endMinutes: number;
} {
  const parts = shiftHours.split(/[-–—]/);
  if (parts.length !== 2) {
    return {
      startMinutes: DEFAULT_START_MINUTES,
      endMinutes: DEFAULT_END_MINUTES,
    };
  }

  const startMinutes = parseTimeTokenToMinutes(parts[0]);
  const endMinutes = parseTimeTokenToMinutes(parts[1]);

  if (
    startMinutes === null ||
    endMinutes === null ||
    endMinutes <= startMinutes
  ) {
    return {
      startMinutes: DEFAULT_START_MINUTES,
      endMinutes: DEFAULT_END_MINUTES,
    };
  }

  return { startMinutes, endMinutes };
}

function formatMinutesAs24h(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

/**
 * Generates daily slot times for a doctor based on shiftHours and slotDurationMinutes.
 */
export function generateSlotTimes(
  shiftHours: string,
  slotDurationMinutes: number,
): string[] {
  const duration = VALID_SLOT_DURATIONS.has(slotDurationMinutes)
    ? slotDurationMinutes
    : 30;
  const { startMinutes, endMinutes } = parseShiftHoursWindow(shiftHours);
  const slots: string[] = [];

  for (let current = startMinutes; current + duration <= endMinutes; current += duration) {
    slots.push(formatMinutesAs24h(current));
  }

  return slots;
}

/**
 * Merges generated slot times with active appointments for a doctor on a given date.
 */
export function buildDoctorSlotGrid(
  shiftHours: string,
  slotDurationMinutes: number,
  activeAppointments: Appointment[],
): DoctorSlotDto[] {
  const slotTimes = generateSlotTimes(shiftHours, slotDurationMinutes);
  const appointmentByTime = new Map<string, Appointment>();
  for (const appt of activeAppointments) {
    appointmentByTime.set(appt.slotTime, appt);
  }

  return slotTimes.map((slotTime) => {
    const existing = appointmentByTime.get(slotTime);
    if (!existing) {
      return {
        slotTime,
        isBooked: false,
        status: "Available",
      };
    }

    return {
      slotTime,
      isBooked: true,
      status: existing.status === "Checked-In" ? "Checked-In" : "Booked",
    };
  });
}
