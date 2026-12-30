import { Router } from "express";
import {
  listFloors,
  patchFloor,
  patchFloorStatus,
  postFloor,
  removeFloor,
} from "../controllers/floorController.js";
import {
  authenticate,
  requirePermission,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-6"));

/**
 * @openapi
 * /api/admin/floors:
 *   get:
 *     summary: List all floor assignments
 *     tags: [Admin Floors]
 *     parameters:
 *       - in: query
 *         name: floor
 *         schema:
 *           type: string
 *       - in: query
 *         name: active
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: List of floor assignments
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/", listFloors);

/**
 * @openapi
 * /api/admin/floors:
 *   post:
 *     summary: Create a new floor assignment
 *     tags: [Admin Floors]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [floor, specialist, doctorName]
 *             properties:
 *               floor:
 *                 type: string
 *               roomNo:
 *                 type: string
 *               specialist:
 *                 type: string
 *               doctorId:
 *                 type: string
 *                 nullable: true
 *               doctorName:
 *                 type: string
 *               active:
 *                 type: boolean
 *               sortOrder:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Floor assignment created
 *       400:
 *         description: Validation error
 */
router.post("/", postFloor);

/**
 * @openapi
 * /api/admin/floors/{id}:
 *   patch:
 *     summary: Update an existing floor assignment
 *     tags: [Admin Floors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               floor:
 *                 type: string
 *               roomNo:
 *                 type: string
 *               specialist:
 *                 type: string
 *               doctorId:
 *                 type: string
 *                 nullable: true
 *               doctorName:
 *                 type: string
 *               active:
 *                 type: boolean
 *               sortOrder:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Floor assignment updated
 *       400:
 *         description: Validation error
 *       404:
 *         description: Floor assignment not found
 */
router.patch("/:id", patchFloor);

/**
 * @openapi
 * /api/admin/floors/{id}/status:
 *   patch:
 *     summary: Toggle or set active status of a floor assignment
 *     tags: [Admin Floors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Floor assignment status updated
 *       404:
 *         description: Floor assignment not found
 */
router.patch("/:id/status", patchFloorStatus);

/**
 * @openapi
 * /api/admin/floors/{id}:
 *   delete:
 *     summary: Delete a floor assignment
 *     tags: [Admin Floors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Floor assignment deleted
 *       404:
 *         description: Floor assignment not found
 */
router.delete("/:id", removeFloor);

export default router;
