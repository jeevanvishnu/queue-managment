import { Router } from "express";
import { getQueue, getSummary } from "../controllers/vitalsController.js";
import { authenticate, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requireRole("Admin", "Vitals Nurse"));

/**
 * @openapi
 * /api/vitals/summary:
 *   get:
 *     summary: Get Vital Signs Station KPI summary
 *     tags: [Vitals]
 *     responses:
 *       200:
 *         description: Vital Signs Station summary
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/summary", getSummary);

/**
 * @openapi
 * /api/vitals/queue:
 *   get:
 *     summary: Get Vital Signs FIFO queue
 *     tags: [Vitals]
 *     responses:
 *       200:
 *         description: FIFO Vital Signs queue
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/queue", getQueue);

export default router;
