import { Router } from "express";
import {
  getBottlenecks,
  getSummary,
  getTokens,
} from "../controllers/dashboardController.js";
import { authenticate, requirePermission } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-1"));

/**
 * @openapi
 * /api/dashboard/summary:
 *   get:
 *     summary: Get dashboard KPIs and stage counts for a period
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [today, weekly, monthly]
 *           default: today
 *     responses:
 *       200:
 *         description: Dashboard KPI summary and stage counts
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/summary", getSummary);

/**
 * @openapi
 * /api/dashboard/tokens:
 *   get:
 *     summary: Get live tokens with computed waitMinutes and optional filters
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [today, weekly, monthly]
 *           default: today
 *       - in: query
 *         name: stage
 *         schema:
 *           type: string
 *           enum: [Reception, Vital Signs, Consultation, Completed]
 *       - in: query
 *         name: visitType
 *         schema:
 *           type: string
 *           enum: [Walk-in, Appointment]
 *       - in: query
 *         name: assignedTo
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Filtered live token list
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/tokens", getTokens);

/**
 * @openapi
 * /api/dashboard/bottlenecks:
 *   get:
 *     summary: Get bottleneck rows for Reception, Vital Signs, and each doctor
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: period
 *         schema:
 *           type: string
 *           enum: [today, weekly, monthly]
 *           default: today
 *     responses:
 *       200:
 *         description: Bottleneck rows sorted by waitingCount descending
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/bottlenecks", getBottlenecks);

export default router;
