import { Router } from "express";
import {
  cancelAppointmentHandler,
  getAppointmentsHandler,
  getDoctorSlotsHandler,
  postAppointmentHandler,
} from "../controllers/appointmentController.js";
import { authenticate, requirePermission } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-2"));

/**
 * @openapi
 * /api/appointments:
 *   get:
 *     summary: List appointments by date and optional doctor
 *     tags: [Appointments]
 *     parameters:
 *       - in: query
 *         name: slotDate
 *         schema:
 *           type: string
 *           example: "2026-12-30"
 *       - in: query
 *         name: doctorId
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: List of appointments
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/", getAppointmentsHandler);

/**
 * @openapi
 * /api/appointments/slots:
 *   get:
 *     summary: Get daily slot grid (Booked vs Available) for an appointment-enabled doctor
 *     tags: [Appointments]
 *     parameters:
 *       - in: query
 *         name: doctorId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: slotDate
 *         schema:
 *           type: string
 *           example: "2026-12-30"
 *     responses:
 *       200:
 *         description: Doctor slot grid
 *       400:
 *         description: Validation error or doctor does not have appointments enabled
 *       404:
 *         description: Doctor not found
 */
router.get("/slots", getDoctorSlotsHandler);

/**
 * @openapi
 * /api/appointments:
 *   post:
 *     summary: Book a new appointment for a patient
 *     tags: [Appointments]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [doctorId, patientName, mobile, slotDate, slotTime]
 *             properties:
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *               patientName:
 *                 type: string
 *               mobile:
 *                 type: string
 *                 example: "+971501234567"
 *               slotDate:
 *                 type: string
 *                 example: "2026-12-30"
 *               slotTime:
 *                 type: string
 *                 example: "10:30"
 *     responses:
 *       201:
 *         description: Appointment booked
 *       400:
 *         description: Validation error
 *       404:
 *         description: Doctor not found
 *       409:
 *         description: Slot already booked
 */
router.post("/", postAppointmentHandler);

/**
 * @openapi
 * /api/appointments/{id}/cancel:
 *   patch:
 *     summary: Cancel a Booked appointment
 *     tags: [Appointments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Appointment cancelled
 *       404:
 *         description: Appointment not found
 *       409:
 *         description: Appointment already checked in
 */
router.patch("/:id/cancel", cancelAppointmentHandler);

export default router;
