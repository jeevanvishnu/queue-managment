import { AppError } from "../middlewares/errorMiddleware.js";

const UAE_TIMEZONE = "Asia/Dubai";
const UAE_OFFSET_MS = 4 * 60 * 60 * 1000;
const WORKING_START_MINUTES = 6 * 60 + 30; // 06:30 AM
const WORKING_END_MINUTES = 23 * 60; // 11:00 PM

export interface UaeDateParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
}

export interface UaeOperationalDayBounds {
  operationalDate: string;
  startOfDay: Date;
  endOfDay: Date;
}

/**
 * Extracts calendar date and clock time components in UAE time (Asia/Dubai).
 */
export function getUaeDateParts(date: Date = new Date()): UaeDateParts {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: UAE_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(date);
  const lookup = new Map<string, string>();
  for (const part of parts) {
    if (part.type !== "literal") {
      lookup.set(part.type, part.value);
    }
  }

  return {
    year: Number(lookup.get("year")),
    month: Number(lookup.get("month")),
    day: Number(lookup.get("day")),
    hour: Number(lookup.get("hour")),
    minute: Number(lookup.get("minute")),
  };
}

/**
 * Returns true if the given timestamp falls within UAE working hours (6:30 AM - 11:00 PM).
 */
export function isWithinUaeWorkingHours(date: Date = new Date()): boolean {
  const { hour, minute } = getUaeDateParts(date);
  const totalMinutes = hour * 60 + minute;
  return (
    totalMinutes >= WORKING_START_MINUTES && totalMinutes < WORKING_END_MINUTES
  );
}

/**
 * Throws a 400 AppError if called outside UAE working hours (6:30 AM - 11:00 PM).
 */
export function assertWithinUaeWorkingHours(date: Date = new Date()): void {
  if (!isWithinUaeWorkingHours(date)) {
    throw new AppError(
      400,
      "Token creation is only allowed during UAE working hours (6:30 AM - 11:00 PM)",
    );
  }
}

function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Returns the UAE operational date (YYYY-MM-DD) and UTC bounds for the day
 * resetting at 6:30 AM Asia/Dubai.
 */
export function getUaeOperationalDayBounds(
  date: Date = new Date(),
): UaeOperationalDayBounds {
  const { year, month, day, hour, minute } = getUaeDateParts(date);
  const totalMinutes = hour * 60 + minute;

  let startUtcMs = Date.UTC(year, month - 1, day, 6, 30, 0, 0) - UAE_OFFSET_MS;

  if (totalMinutes < WORKING_START_MINUTES) {
    startUtcMs -= 24 * 60 * 60 * 1000;
  }

  const startOfDay = new Date(startUtcMs);
  const endOfDay = new Date(startUtcMs + 24 * 60 * 60 * 1000);
  const startParts = getUaeDateParts(startOfDay);

  return {
    operationalDate: formatDateKey(
      startParts.year,
      startParts.month,
      startParts.day,
    ),
    startOfDay,
    endOfDay,
  };
}

/**
 * Returns the UAE operational date string (YYYY-MM-DD) for the given timestamp.
 */
export function getUaeOperationalDate(date: Date = new Date()): string {
  return getUaeOperationalDayBounds(date).operationalDate;
}
