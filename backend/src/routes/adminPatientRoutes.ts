import { Router } from "express";
import {
  deletePatient,
  getPatients,
  patchPatient,
} from "../controllers/patientController.js";
import { authenticate, requirePermission } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-5"));

/**
 * @openapi
 * /api/admin/patients:
 *   get:
 *     summary: List registered patients with visit counts and optional search
 *     tags: [Admin Patients]
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Filter by patient name or phone number
 *     responses:
 *       200:
 *         description: Registered patients list and total count
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Admin role required
 */
router.get("/", getPatients);

/**
 * @openapi
 * /api/admin/patients/{id}:
 *   patch:
 *     summary: Edit a registered patient's name, phone, or visit count
 *     tags: [Admin Patients]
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
 *               patientName:
 *                 type: string
 *               phone:
 *                 type: string
 *               visitCount:
 *                 type: integer
 *                 minimum: 0
 *     responses:
 *       200:
 *         description: Updated patient record
 *       400:
 *         description: Validation error
 *       404:
 *         description: Patient not found
 *       409:
 *         description: Duplicate patient name and phone conflict
 */
router.patch("/:id", patchPatient);

/**
 * @openapi
 * /api/admin/patients/{id}:
 *   delete:
 *     summary: Delete a registered patient record
 *     tags: [Admin Patients]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Deleted patient record
 *       404:
 *         description: Patient not found
 */
router.delete("/:id", deletePatient);

export default router;
