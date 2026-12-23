import { Router } from "express";
import { getQueue, getSummary } from "../controllers/receptionController.js";
import { authenticate, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requireRole("Admin", "Receptionist"));

/**
 * @openapi
 * /api/reception/summary:
 *   get:
 *     summary: Get Receptionist Console KPI summary
 *     tags: [Reception]
 *     responses:
 *       200:
 *         description: Receptionist Console summary
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/summary", getSummary);

/**
 * @openapi
 * /api/reception/queue:
 *   get:
 *     summary: Get Reception FIFO queue with optional visitType filter
 *     tags: [Reception]
 *     parameters:
 *       - in: query
 *         name: visitType
 *         schema:
 *           type: string
 *           enum: [All, Walk-in, Appointment]
 *     responses:
 *       200:
 *         description: FIFO Reception queue and appointmentWaitingCount
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/queue", getQueue);

export default router;
