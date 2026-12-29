import { and, asc, eq, inArray } from "drizzle-orm";
import { getDatabase } from "../config/db.js";
import { doctors } from "../models/doctorModel.js";
import { tokens } from "../models/tokenModel.js";

export interface PublicReceptionTvRow {
  id: string;
  tokenNumber: string;
  counter: string;
  status: string;
}

export interface PublicDoctorTvRow {
  id: string;
  tokenNumber: string;
  room: string;
  doctor: string;
  status: string;
}

/**
 * Returns currently called (In Progress) Reception tokens for the given operational date ordered FIFO.
 */
export async function findPublicReceptionTvRows(
  tokenDate: string,
): Promise<PublicReceptionTvRow[]> {
  const db = getDatabase();
  return db
    .select({
      id: tokens.id,
      tokenNumber: tokens.tokenNumber,
      counter: tokens.assignedTo,
      status: tokens.status,
    })
    .from(tokens)
    .where(
      and(
        eq(tokens.stage, "Reception"),
        eq(tokens.status, "In Progress"),
        eq(tokens.tokenDate, tokenDate),
      ),
    )
    .orderBy(asc(tokens.stageUpdatedAt), asc(tokens.issuedAt));
}

/**
 * Returns currently called (In Progress) Vital Signs and Consultation tokens for the given operational date.
 */
export async function findPublicDoctorTvRows(
  tokenDate: string,
): Promise<PublicDoctorTvRow[]> {
  const db = getDatabase();
  const rows = await db
    .select({
      id: tokens.id,
      tokenNumber: tokens.tokenNumber,
      stage: tokens.stage,
      assignedTo: tokens.assignedTo,
      status: tokens.status,
      doctorRoom: doctors.room,
      doctorFirstName: doctors.firstName,
      doctorLastName: doctors.lastName,
    })
    .from(tokens)
    .leftJoin(doctors, eq(tokens.doctorId, doctors.id))
    .where(
      and(
        inArray(tokens.stage, ["Vital Signs", "Consultation"]),
        eq(tokens.status, "In Progress"),
        eq(tokens.tokenDate, tokenDate),
      ),
    )
    .orderBy(asc(tokens.stageUpdatedAt), asc(tokens.issuedAt));

  return rows.map((row) => {
    const doctorName =
      row.doctorFirstName && row.doctorLastName
        ? `Dr. ${row.doctorFirstName} ${row.doctorLastName}`
        : "";

    if (row.stage === "Vital Signs") {
      return {
        id: row.id,
        tokenNumber: row.tokenNumber,
        room: row.assignedTo.trim() || "Room —",
        doctor: "Vital Counter",
        status: row.status,
      };
    }

    return {
      id: row.id,
      tokenNumber: row.tokenNumber,
      room: row.doctorRoom ?? "Room —",
      doctor: doctorName || row.assignedTo,
      status: row.status,
    };
  });
}
