import { Router } from "express";
import {
  deleteDoctor,
  getDoctorConsoleHandler,
  getDoctors,
  updateDoctor,
} from "../controllers/doctorController.js";
import {
  authenticate,
  requireAnyPermission,
  requirePermission,
} from "../middlewares/authMiddleware.js";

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
router.get(
  "/",
  requireAnyPermission("perm-2", "perm-3", "perm-4", "perm-5"),
  getDoctors,
);

/**
 * @openapi
 * /api/doctors/{id}:
 *   patch:
 *     summary: Update a doctor profile, room, shift hours, or availability status
 *     description: >
 *       Users with perm-5 (Manage Doctors, Staff & Roles) can update any field on any doctor.
 *       Users with perm-7 (Update Own Doctor Availability Status) can only update the status
 *       field on their own linked doctor profile.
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
 *               specialty:
 *                 type: string
 *               room:
 *                 type: string
 *               shiftHours:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Available, In Consultation, On Break, Offline]
 *     responses:
 *       200:
 *         description: Updated doctor profile
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions or attempting to update another doctor/restricted field
 *       404:
 *         description: Doctor not found
 */
router.patch("/:id", requireAnyPermission("perm-5", "perm-7"), updateDoctor);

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
router.delete("/:id", requirePermission("perm-5"), deleteDoctor);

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
  requirePermission("perm-4"),
  getDoctorConsoleHandler,
);

export default router;
