import { Router } from "express";
import {
  getDoctorTvDisplay,
  getKioskDisplay,
  getReceptionTvDisplay,
  postKioskToken,
  postVerifyKioskOtp,
} from "../controllers/displayController.js";

const router = Router();

/**
 * @openapi
 * /api/display/kiosk:
 *   get:
 *     summary: Get public Self-Service Kiosk status, config, and active ads
 *     tags: [Public Display]
 *     responses:
 *       200:
 *         description: Public kiosk payload (always 200 even when displayEnabled is false)
 */
router.get("/kiosk", getKioskDisplay);

/**
 * @openapi
 * /api/display/kiosk/tokens:
 *   post:
 *     summary: Issue a self-service reception token from the public kiosk
 *     tags: [Public Display]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientName]
 *             properties:
 *               patientName:
 *                 type: string
 *               mobile:
 *                 type: string
 *                 nullable: true
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *     responses:
 *       200:
 *         description: OTP required and sent (testing mode returns otp)
 *       201:
 *         description: Issued kiosk token directly (returning verified patient or no mobile)
 *       400:
 *         description: Validation error or outside UAE working hours
 *       403:
 *         description: Kiosk display is currently disabled
 */
router.post("/kiosk/tokens", postKioskToken);

/**
 * @openapi
 * /api/display/kiosk/tokens/verify-otp:
 *   post:
 *     summary: Verify 4-digit OTP, register patient, and issue a self-service kiosk token
 *     tags: [Public Display]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientName, mobile, otp]
 *             properties:
 *               patientName:
 *                 type: string
 *               mobile:
 *                 type: string
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *               otp:
 *                 type: string
 *                 example: "4821"
 *     responses:
 *       201:
 *         description: OTP verified and kiosk token issued
 *       400:
 *         description: Invalid or expired OTP, validation error, or outside UAE working hours
 *       403:
 *         description: Kiosk display is currently disabled
 */
router.post("/kiosk/tokens/verify-otp", postVerifyKioskOtp);

/**
 * @openapi
 * /api/display/tv/reception:
 *   get:
 *     summary: Get public Reception TV waiting-room display status, queue rows, and active ads
 *     tags: [Public Display]
 *     responses:
 *       200:
 *         description: Public Reception TV payload (always 200 even when displayEnabled is false)
 */
router.get("/tv/reception", getReceptionTvDisplay);

/**
 * @openapi
 * /api/display/tv/doctor:
 *   get:
 *     summary: Get public Doctor TV waiting-room display status, queue rows, and active ads
 *     tags: [Public Display]
 *     responses:
 *       200:
 *         description: Public Doctor TV payload (always 200 even when displayEnabled is false)
 */
router.get("/tv/doctor", getDoctorTvDisplay);

export default router;
