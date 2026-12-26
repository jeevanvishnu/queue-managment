import { Router } from "express";
import {
  createUser,
  getUsers,
  updateUser,
  updateUserStatus,
} from "../controllers/userController.js";
import {
  authenticate,
  requirePermission,
} from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-5"));

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: List staff users with optional role, status, and search filters
 *     tags: [Users]
 *     parameters:
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [Admin, Receptionist, Vitals Nurse, Doctor]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Active, Disabled]
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Matches firstName, lastName, email, or assignedStation
 *     responses:
 *       200:
 *         description: Staff user list (without passwordHash)
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/", getUsers);

/**
 * @openapi
 * /api/users:
 *   post:
 *     summary: Create a new staff user (auto-creates linked doctor if role is Doctor)
 *     tags: [Users]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [firstName, lastName, email, password, role, assignedStation]
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *               password:
 *                 type: string
 *                 minLength: 6
 *               role:
 *                 type: string
 *                 enum: [Admin, Receptionist, Vitals Nurse, Doctor]
 *               assignedStation:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Active, Disabled]
 *     responses:
 *       201:
 *         description: Created staff user
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       409:
 *         description: Duplicate email
 */
router.post("/", createUser);

/**
 * @openapi
 * /api/users/{id}:
 *   patch:
 *     summary: Update a staff user and sync linked doctor profile if applicable
 *     tags: [Users]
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
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               phone:
 *                 type: string
 *               password:
 *                 type: string
 *                 minLength: 6
 *               role:
 *                 type: string
 *                 enum: [Admin, Receptionist, Vitals Nurse, Doctor]
 *               assignedStation:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Active, Disabled]
 *     responses:
 *       200:
 *         description: Updated staff user
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Staff user not found
 *       409:
 *         description: Duplicate email
 */
router.patch("/:id", updateUser);

/**
 * @openapi
 * /api/users/{id}/status:
 *   patch:
 *     summary: Enable or disable a staff user and sync linked doctor status
 *     tags: [Users]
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
 *             required: [status]
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Active, Disabled]
 *     responses:
 *       200:
 *         description: Updated staff user status
 *       400:
 *         description: Validation error
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       404:
 *         description: Staff user not found
 */
router.patch("/:id/status", updateUserStatus);

export default router;
