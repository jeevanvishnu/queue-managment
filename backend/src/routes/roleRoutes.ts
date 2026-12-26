import { Router } from "express";
import {
  getPermissions,
  getSummary,
  updatePermission,
} from "../controllers/roleController.js";
import { authenticate, requirePermission } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-5"));

/**
 * @openapi
 * /api/roles/summary:
 *   get:
 *     summary: Get all 4 system roles with active login counts
 *     tags: [Roles]
 *     responses:
 *       200:
 *         description: Role summary list
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/summary", getSummary);

/**
 * @openapi
 * /api/roles/permissions:
 *   get:
 *     summary: Get all capabilities and their boolean permission matrix per role
 *     tags: [Roles]
 *     responses:
 *       200:
 *         description: Role permission matrix
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/permissions", getPermissions);

/**
 * @openapi
 * /api/roles/permissions/{id}:
 *   patch:
 *     summary: Toggle a capability permission for Receptionist, Vitals Nurse, or Doctor
 *     tags: [Roles]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Capability permission ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [role, enabled]
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [Admin, Receptionist, Vitals Nurse, Doctor]
 *               enabled:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Updated role permission record
 *       400:
 *         description: Validation error or attempted to modify locked Admin permissions
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Role permission not found
 */
router.patch("/permissions/:id", updatePermission);

export default router;
