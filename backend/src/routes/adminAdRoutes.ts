import express, { Router } from "express";
import {
  listAds,
  listBottomTexts,
  patchAd,
  patchAdStatus,
  patchBottomText,
  postAd,
  postBottomText,
  removeAd,
  removeBottomText,
  uploadAd,
} from "../controllers/adController.js";
import { authenticate, requirePermission } from "../middlewares/authMiddleware.js";

const router = Router();

router.use(authenticate, requirePermission("perm-6"));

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
 *           enum: [all, kiosk, reception, doctor, floor]
 *       - in: query
 *         name: targetFloor
 *         schema:
 *           type: string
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
 *                 enum: [all, kiosk, reception, doctor, floor]
 *               targetFloor:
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
 * /api/admin/ads/bottom-texts:
 *   get:
 *     summary: List all bottom screen text items
 *     tags: [Admin Ads]
 *     parameters:
 *       - in: query
 *         name: displayTarget
 *         schema:
 *           type: string
 *           enum: [all, kiosk, reception, doctor, floor]
 *       - in: query
 *         name: targetFloor
 *         schema:
 *           type: string
 *       - in: query
 *         name: active
 *         schema:
 *           type: boolean
 *     responses:
 *       200:
 *         description: List of bottom screen text items
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Insufficient role permissions
 */
router.get("/bottom-texts", listBottomTexts);

/**
 * @openapi
 * /api/admin/ads/bottom-texts:
 *   post:
 *     summary: Create a new bottom screen text item
 *     tags: [Admin Ads]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text:
 *                 type: string
 *               displayTarget:
 *                 type: string
 *                 enum: [all, kiosk, reception, doctor, floor]
 *               targetFloor:
 *                 type: string
 *                 nullable: true
 *               active:
 *                 type: boolean
 *               sortOrder:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Created bottom screen text item
 *       400:
 *         description: Validation error
 */
router.post("/bottom-texts", postBottomText);

/**
 * @openapi
 * /api/admin/ads/bottom-texts/{id}:
 *   patch:
 *     summary: Update an existing bottom screen text item
 *     tags: [Admin Ads]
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
 *               text:
 *                 type: string
 *               displayTarget:
 *                 type: string
 *                 enum: [all, kiosk, reception, doctor, floor]
 *               targetFloor:
 *                 type: string
 *                 nullable: true
 *               active:
 *                 type: boolean
 *               sortOrder:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Updated bottom screen text item
 *       400:
 *         description: Validation error
 *       404:
 *         description: Bottom screen text not found
 */
router.patch("/bottom-texts/:id", patchBottomText);

/**
 * @openapi
 * /api/admin/ads/bottom-texts/{id}:
 *   delete:
 *     summary: Delete a bottom screen text item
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
 *         description: Deleted bottom screen text item
 *       404:
 *         description: Bottom screen text not found
 */
router.delete("/bottom-texts/:id", removeBottomText);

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
