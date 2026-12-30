import { Router } from "express";
import {
  callTokenHandler,
  completeTokenHandler,
  createReceptionToken,
  createReportToken,
  createRevisitToken,
  createToken,
  createVitalToken,
  deleteTokenHandler,
  holdTokenHandler,
  recallTokenHandler,
  transferTokenHandler,
  updateStage,
} from "../controllers/tokenController.js";
import {
  authenticate,
  requirePermission,
} from "../middlewares/authMiddleware.js";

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
 *                 nullable: true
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
 * /api/tokens/reception:
 *   post:
 *     summary: Create a new token directly in Reception stage and broadcast via WebSocket
 *     tags: [Tokens]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientName]
 *             properties:
 *               patientName:
 *                 type: string
 *               comments:
 *                 type: string
 *                 nullable: true
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *               slotDate:
 *                 type: string
 *                 nullable: true
 *               slotTime:
 *                 type: string
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Created Reception token
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.post("/reception", requirePermission("perm-2"), createReceptionToken);

/**
 * @openapi
 * /api/tokens/vital:
 *   post:
 *     summary: Create a new token directly in Vital Signs stage and broadcast via WebSocket
 *     tags: [Tokens]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientName]
 *             properties:
 *               patientName:
 *                 type: string
 *               comments:
 *                 type: string
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Created Vital Signs token
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Assigned doctor not found
 */
router.post("/vital", createVitalToken);

/**
 * @openapi
 * /api/tokens/report:
 *   post:
 *     summary: Create a new Report token directly in Consultation for the selected doctor and broadcast via WebSocket
 *     tags: [Tokens]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientName, doctorId]
 *             properties:
 *               patientName:
 *                 type: string
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *               comments:
 *                 type: string
 *                 nullable: true
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *     responses:
 *       201:
 *         description: Created Report token in Consultation stage
 *       400:
 *         description: Validation error or selected doctor is On Break / Offline
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Assigned doctor not found
 */
router.post("/report", requirePermission("perm-2"), createReportToken);

/**
 * @openapi
 * /api/tokens/revisit:
 *   post:
 *     summary: Create a new Revisit token in Vital Signs stage (for Vitals to assign a doctor) and broadcast via WebSocket
 *     tags: [Tokens]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [patientName]
 *             properties:
 *               patientName:
 *                 type: string
 *               comments:
 *                 type: string
 *                 nullable: true
 *               visitType:
 *                 type: string
 *                 enum: [Walk-in, Appointment]
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *                 nullable: true
 *     responses:
 *       201:
 *         description: Created Revisit token in Vital Signs stage
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Assigned doctor not found
 */
router.post("/revisit", requirePermission("perm-2"), createRevisitToken);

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

/**
 * @openapi
 * /api/tokens/{id}/call:
 *   patch:
 *     summary: Mark a token as In Progress at its current stage and broadcast via WebSocket
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               assignedTo:
 *                 type: string
 *     responses:
 *       200:
 *         description: Called token
 *       400:
 *         description: Validation error or completed token
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Token not found
 */
router.patch("/:id/call", callTokenHandler);

/**
 * @openapi
 * /api/tokens/{id}/recall:
 *   post:
 *     summary: Broadcast a WebSocket recall event for a token without changing its stage
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Recalled token
 *       400:
 *         description: Validation error or completed token
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Token not found
 */
router.post("/:id/recall", recallTokenHandler);

/**
 * @openapi
 * /api/tokens/{id}/hold:
 *   patch:
 *     summary: Set a token status to On Hold and broadcast via WebSocket
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Token placed on hold
 *       400:
 *         description: Validation error or completed token
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Token not found
 */
router.patch("/:id/hold", holdTokenHandler);

/**
 * @openapi
 * /api/tokens/{id}/transfer:
 *   patch:
 *     summary: Transfer a token from Vital Signs to Consultation for a selected doctor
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
 *             required: [doctorId]
 *             properties:
 *               doctorId:
 *                 type: string
 *                 format: uuid
 *     responses:
 *       200:
 *         description: Transferred token
 *       400:
 *         description: Validation error, completed token, or doctor is On Break or Offline
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Token or doctor not found
 */
router.patch("/:id/transfer", transferTokenHandler);

/**
 * @openapi
 * /api/tokens/{id}/complete:
 *   patch:
 *     summary: Complete a consultation token and set doctor status to Available
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Completed consultation token
 *       400:
 *         description: Validation error or token already completed
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Token not found
 */
router.patch("/:id/complete", completeTokenHandler);

/**
 * @openapi
 * /api/tokens/{id}:
 *   delete:
 *     summary: Remove/cancel a token from the queue and broadcast via WebSocket
 *     tags: [Tokens]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Deleted token
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       404:
 *         description: Token not found
 */
router.delete("/:id", deleteTokenHandler);

export default router;
