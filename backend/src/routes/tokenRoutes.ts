import { Router } from "express";
import { createToken, updateStage } from "../controllers/tokenController.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate);

/**
 * @openapi
 * /api/tokens:
 *   post:
 *     summary: Create a new Walk-in or Appointment token and broadcast via WebSocket
 *     tags: [Tokens]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientName, visitType]
 *             properties:
 *               patientName:
 *                 type: string
 *               patientMeta:
 *                 type: string
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *               assignedTo:
 *                 type: string
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *               slotDate:
 *                 type: string
 *                 nullable: true
 *               slotTime:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Created token
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Assigned doctor not found
 */
router.post("/", createToken);

/**
 * @openapi
 * /api/tokens/{id}/stage:
 *   patch:
 *     summary: Advance or update a token stage and broadcast via WebSocket
 *     tags: [Tokens]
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
 *             required: [stage]
 *             properties:
 *               stage:
 *                 type: string
 *                 enum: [Reception, Vital Signs, Consultation, Completed]
 *               status:
 *                 type: string
 *                 enum: [Waiting, In Progress, On Hold, Delayed, Completed]
 *               assignedTo:
 *                 type: string
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *               vitals:
 *                 type: object
 *                 nullable: true
 *                 properties:
 *                   bp:
 *                     type: string
 *                   temp:
 *                     type: string
 *                   hr:
 *                     type: string
 *                   spo2:
 *                     type: string
 *                   weight:
 *                     type: string
 *               consultationNotes:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       200:
 *         description: Updated token
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Token or doctor not found
 */
router.patch("/:id/stage", updateStage);

export default router;
