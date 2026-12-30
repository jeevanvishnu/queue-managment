import { Router } from "express";
import {
  getDoctorTvDisplay,
  getFloorDisplay,
  getKioskAppointmentDoctors,
  getKioskDisplay,
  getReceptionTvDisplay,
  postKioskAppointmentVerify,
  postKioskToken,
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
 *             required: [patientName, mobile]
 *             properties:
 *               patientName:
 *                 type: string
 *               mobile:
 *                 type: string
 *                 example: "+971501234567"
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *     responses:
 *       201:
 *         description: Issued kiosk token after validating +971 UAE mobile number
 *       400:
 *         description: Validation error or outside UAE working hours
 *       403:
 *         description: Kiosk display is currently disabled
 */
router.post("/kiosk/tokens", postKioskToken);

/**
 * @openapi
 * /api/display/kiosk/appointments/doctors:
 *   get:
 *     summary: Get appointment-enabled doctors and today's slot grid (Booked vs Available) for the public kiosk
 *     tags: [Public Display]
 *     responses:
 *       200:
 *         description: List of appointment-enabled doctors and today's slots
 *       403:
 *         description: Kiosk display is currently disabled
 */
router.get("/kiosk/appointments/doctors", getKioskAppointmentDoctors);

/**
 * @openapi
 * /api/display/kiosk/appointments/verify:
 *   post:
 *     summary: Verify a booked appointment at the public kiosk and generate a Reception token
 *     tags: [Public Display]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [doctorId, slotTime, mobile]
 *             properties:
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *               slotTime:
 *                 type: string
 *                 example: "10:30"
 *               mobile:
 *                 type: string
 *                 example: "+971501234567"
 *     responses:
 *       201:
 *         description: Verified appointment and issued Reception token
 *       400:
 *         description: Invalid mobile number or outside UAE working hours
 *       403:
 *         description: Kiosk display is currently disabled
 *       404:
 *         description: Appointment or doctor not found
 *       409:
 *         description: Appointment already checked in
 */
router.post("/kiosk/appointments/verify", postKioskAppointmentVerify);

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

/**
 * @openapi
 * /api/display/floor/{floorSlug}:
 *   get:
 *     summary: Get public floor directory display for a specific floor
 *     tags: [Public Display]
 *     parameters:
 *       - in: path
 *         name: floorSlug
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Public floor display payload (always 200 even when displayEnabled is false)
 */
router.get("/floor/:floorSlug", getFloorDisplay);

export default router;
