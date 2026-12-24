import { Router } from "express";
import {
  getTvConfig,
  putTvConfig,
} from "../controllers/displaySettingsController.js";
import { authenticate, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requireRole("Admin"));

/**
 * @openapi
 * /api/admin/tv:
 *   get:
 *     summary: Get TV Waiting-Room Display settings
 *     tags: [Admin TV]
 *     responses:
 *       200:
 *         description: Current TV Waiting-Room Display configuration
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/", getTvConfig);

/**
 * @openapi
 * /api/admin/tv/config:
 *   put:
 *     summary: Update TV Waiting-Room Display settings
 *     tags: [Admin TV]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               tvDisplayEnabled:
 *                 type: boolean
 *               receptionTvEnabled:
 *                 type: boolean
 *               doctorTvEnabled:
 *                 type: boolean
 *               tvOfflineMessage:
 *                 type: string
 *               layoutMode:
 *                 type: string
 *                 enum: [Split View, Stage-wise Board, Doctor-wise Grid]
 *               showRoomNumber:
 *                 type: boolean
 *               showDoctorName:
 *                 type: boolean
 *               showWaitEstimate:
 *                 type: boolean
 *               tickerEnabled:
 *                 type: boolean
 *               tickerText:
 *                 type: string
 *               chimeEnabled:
 *                 type: boolean
 *               voiceCalloutEnabled:
 *                 type: boolean
 *               refreshSeconds:
 *                 type: integer
 *                 enum: [5, 10, 15]
 *     responses:
 *       200:
 *         description: Updated TV Waiting-Room Display configuration
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.put("/config", putTvConfig);

export default router;
