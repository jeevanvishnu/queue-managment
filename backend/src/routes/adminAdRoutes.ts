import express, { Router } from "express";
import {
  listAds,
  patchAd,
  patchAdStatus,
  postAd,
  removeAd,
  uploadAd,
} from "../controllers/adController.js";
import { authenticate, requireRole } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requireRole("Admin"));

/**
 * @openapi
 * /api/admin/ads:
 *   get:
 *     summary: List all advertisements
 *     tags: [Admin Ads]
 *     parameters:
 *       - in: query
 *         name: displayTarget
 *         schema:
 *           type: string
 *           enum: [all, kiosk, reception, doctor]
 *       - in: query
 *         name: active
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: List of advertisements
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/", listAds);

/**
 * @openapi
 * /api/admin/ads/upload:
 *   post:
 *     summary: Upload an advertisement image or video to Cloudinary
 *     tags: [Admin Ads]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               dataUrl:
 *                 type: string
 *               base64:
 *                 type: string
 *               mimeType:
 *                 type: string
 *     responses:
 *       201:
 *         description: Uploaded Cloudinary URL, public ID, and media type
 *       400:
 *         description: Invalid or unsupported media file
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 *       413:
 *         description: Uploaded media or JSON payload exceeds size limit
 */
router.post(
  "/upload",
  express.raw({ type: ["image/*", "video/*"], limit: "100mb" }),
  express.json({ limit: "140mb" }),
  uploadAd,
);

/**
 * @openapi
 * /api/admin/ads:
 *   post:
 *     summary: Create a new advertisement
 *     tags: [Admin Ads]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, mediaType, cloudinaryPublicId, cloudinaryUrl]
 *             properties:
 *               title:
 *                 type: string
 *               mediaType:
 *                 type: string
 *                 enum: [image, video]
 *               cloudinaryPublicId:
 *                 type: string
 *               cloudinaryUrl:
 *                 type: string
 *               durationSec:
 *                 type: integer
 *               displayTarget:
 *                 type: string
 *                 enum: [all, kiosk, reception, doctor]
 *               adText:
 *                 type: string
 *                 nullable: true
 *               active:
 *                 type: boolean
 *               sortOrder:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Created advertisement
 *       400:
 *         description: Validation error
 */
router.post("/", postAd);

/**
 * @openapi
 * /api/admin/ads/{id}:
 *   patch:
 *     summary: Update an existing advertisement
 *     tags: [Admin Ads]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Updated advertisement
 *       400:
 *         description: Validation error
 *       404:
 *         description: Advertisement not found
 */
router.patch("/:id", patchAd);

/**
 * @openapi
 * /api/admin/ads/{id}/status:
 *   patch:
 *     summary: Toggle or set advertisement active status
 *     tags: [Admin Ads]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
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
 *         description: Updated advertisement status
 *       404:
 *         description: Advertisement not found
 */
router.patch("/:id/status", patchAdStatus);

/**
 * @openapi
 * /api/admin/ads/{id}:
 *   delete:
 *     summary: Delete an advertisement and destroy its Cloudinary asset
 *     tags: [Admin Ads]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Deleted advertisement
 *       404:
 *         description: Advertisement not found
 */
router.delete("/:id", removeAd);

export default router;
