import { Router } from "express";
import {
  createDoctor,
  deleteDoctor,
  getDoctorConsoleHandler,
  getDoctors,
  updateDoctor,
} from "../controllers/doctorController.js";
import { authenticate, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/doctors:
 *   get:
 *     summary: Get doctor summary counts and filtered doctor list with live queueLoad
 *     tags: [Doctors]
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Available, In Consultation, On Break, Offline]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Matches firstName, lastName, specialty, or room
 *     responses:
 *       200:
 *         description: Doctor summary and list
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/", requireRole("Admin"), getDoctors);

/**
 * @openapi
 * /api/doctors:
 *   post:
 *     summary: Create a new doctor profile
 *     tags: [Doctors]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, qualification, specialty, room, shiftHours]
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               qualification:
 *                 type: string
 *               specialty:
 *                 type: string
 *               room:
 *                 type: string
 *               shiftHours:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Available, In Consultation, On Break, Offline]
 *               linkedUserId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Created doctor profile
 *       400:
 *         description: Validation error or linked user does not have Doctor role
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Linked user not found
 *       409:
 *         description: Linked user already assigned to another doctor profile
 */
router.post("/", requireRole("Admin"), createDoctor);

/**
 * @openapi
 * /api/doctors/{id}:
 *   patch:
 *     summary: Update a doctor profile, room, shift hours, availability status, or linkedUserId
 *     tags: [Doctors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               qualification:
 *                 type: string
 *               specialty:
 *                 type: string
 *               room:
 *                 type: string
 *               shiftHours:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Available, In Consultation, On Break, Offline]
 *               linkedUserId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Updated doctor profile
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Doctor or linked user not found
 *       409:
 *         description: Linked user already assigned to another doctor profile
 */
router.patch("/:id", requireRole("Admin"), updateDoctor);

/**
 * @openapi
 * /api/doctors/{id}:
 *   delete:
 *     summary: Delete a doctor profile (blocked if active tokens exist in queue)
 *     tags: [Doctors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Deleted doctor profile
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Doctor not found
 *       409:
 *         description: Doctor has active non-completed tokens in queue
 */
router.delete("/:id", requireRole("Admin"), deleteDoctor);

/**
 * @openapi
 * /api/doctors/{id}/console:
 *   get:
 *     summary: Get Doctor Consultation Console KPIs, active patient, and FIFO waiting queue
 *     tags: [Doctors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Doctor Consultation Console data
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Doctor not found
 */
router.get(
  "/:id/console",
  requireRole("Admin", "Doctor"),
  getDoctorConsoleHandler,
);

export default router;
