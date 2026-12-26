import { Router } from "express";
import {
  getKioskConfig,
  putKioskConfig,
} from "../controllers/displaySettingsController.js";
import { authenticate, requirePermission } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-6"));

/**
 * @openapi
 * /api/admin/kiosk:
 *   get:
 *     summary: Get Self-Service Kiosk display settings
 *     tags: [Admin Kiosk]
 *     responses:
 *       200:
 *         description: Current Self-Service Kiosk configuration
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/", getKioskConfig);

/**
 * @openapi
 * /api/admin/kiosk/config:
 *   put:
 *     summary: Update Self-Service Kiosk display settings
 *     tags: [Admin Kiosk]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               kioskDisplayEnabled:
 *                 type: boolean
 *               kioskOfflineMessage:
 *                 type: string
 *     responses:
 *       200:
 *         description: Updated Self-Service Kiosk configuration
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.put("/config", putKioskConfig);

export default router;
