import { Router } from "express";
import { login, logout, me } from "../controllers/authController.js";
import { authenticate } from "../middlewares/authMiddleware.js";

const router = Router();

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     summary: Sign in with staff email and password
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, password]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Signed in successfully; sets HTTP-only auth cookie
 *       400:
 *         description: Validation error
 *       401:
 *         description: Invalid email or password
 *       403:
 *         description: Account is disabled
 */
router.post("/login", login);

/**
 * @openapi
 * /api/auth/logout:
 *   post:
 *     summary: Sign out and clear HTTP-only auth cookie
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
router.post("/logout", logout);

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     summary: Get current authenticated staff user and effective permissions
 *     tags: [Auth]
 *     responses:
 *       200:
 *         description: Current user and permissions
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Account is disabled
 */
router.get("/me", authenticate, me);

export default router;
