import crypto from "node:crypto";
import logger from "../config/logger.js";
import { AppError } from "../middlewares/errorMiddleware.js";
import {
  createPatientOtp,
  findActiveOtpCodes,
  findValidOtpForVerification,
  markOtpVerified,
} from "../repositories/patientRepository.js";

export const OTP_EXPIRY_SECONDS = 300;
const MAX_OTP_GENERATION_ATTEMPTS = 25;

export interface OtpDispatchResult {
  otp: string;
  expiresInSeconds: number;
}

/**
 * Normalizes a patient's mobile number for consistent matching.
 */
export function normalizePhone(phone: string): string {
  return phone.trim().replace(/\s+/g, " ");
}

/**
 * Generates a unique 4-digit OTP code not currently active in patient_otps.
 */
async function generateUniqueFourDigitOtp(now: Date): Promise<string> {
  const activeCodes = new Set(await findActiveOtpCodes(now));

  for (let attempt = 0; attempt < MAX_OTP_GENERATION_ATTEMPTS; attempt += 1) {
    const candidate = String(crypto.randomInt(1000, 10000));
    if (!activeCodes.has(candidate)) {
      return candidate;
    }
  }

  throw new AppError(
    503,
    "Unable to generate a unique OTP code right now. Please try again.",
  );
}

/**
 * Dispatches an OTP code via the configured provider (testing mode now; Twilio SMS in future).
 */
async function sendOtpCode(phone: string, otpCode: string): Promise<void> {
  // Future integration point: dispatch SMS via Twilio when configured.
  logger.info(`OTP generated for ${phone}: ${otpCode} (testing mode)`);
}

/**
 * Creates, stores, and dispatches a unique 4-digit OTP for kiosk verification.
 */
export async function issueKioskOtp(
  patientName: string,
  phone: string,
): Promise<OtpDispatchResult> {
  const now = new Date();
  const normalizedPhone = normalizePhone(phone);
  const otp = await generateUniqueFourDigitOtp(now);
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_SECONDS * 1000);

  await createPatientOtp({
    patientName: patientName.trim(),
    phone: normalizedPhone,
    otpCode: otp,
    expiresAt,
  });

  await sendOtpCode(normalizedPhone, otp);

  return {
    otp,
    expiresInSeconds: OTP_EXPIRY_SECONDS,
  };
}

/**
 * Validates and consumes a 4-digit OTP code for the given patient name and mobile number.
 */
export async function verifyKioskOtp(
  patientName: string,
  phone: string,
  otpCode: string,
): Promise<void> {
  const now = new Date();
  const normalizedPhone = normalizePhone(phone);
  const validOtp = await findValidOtpForVerification(
    patientName,
    normalizedPhone,
    otpCode.trim(),
    now,
  );

  if (!validOtp) {
    throw new AppError(400, "Invalid or expired OTP code.");
  }

  await markOtpVerified(validOtp.id, now);
}
