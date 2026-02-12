/**
 * Photo Routes — Streaming upload (not base64)
 */

import { Router } from "express";
import multer from "multer";
import path from "path";
import { v4 as uuid } from "uuid";
import { asyncHandler } from "../middleware/errorHandler";
import { supabase } from "../services/supabase";

const router = Router();

// Multer config for disk storage
const storage = multer.diskStorage({
  destination: path.join(__dirname, "..", "..", "uploads"),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    cb(null, `${uuid()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB max
  fileFilter: (_req, file, cb) => {
    const allowed = /jpeg|jpg|png|webp|heic/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    cb(null, ext || mime);
  },
});

// ─── UPLOAD PHOTO ───────────────────────────────────────────
router.post(
  "/upload",
  upload.single("photo"),
  asyncHandler(async (req, res) => {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: "No photo uploaded" });
    }

    const { jobId, zoneId, subZoneId } = req.body;

    // Upload to Supabase Storage if available
    let publicUrl = `/uploads/${file.filename}`;

    if (supabase) {
      try {
        const storagePath = `inspections/${jobId}/${file.filename}`;
        const { error } = await supabase.storage
          .from("inspection-photos")
          .upload(storagePath, require("fs").readFileSync(file.path), {
            contentType: file.mimetype,
            upsert: true,
          });

        if (!error) {
          const { data: urlData } = supabase.storage
            .from("inspection-photos")
            .getPublicUrl(storagePath);
          publicUrl = urlData.publicUrl;
        }
      } catch (e) {
        console.warn("Supabase upload failed, using local:", e);
      }
    }

    res.json({
      url: publicUrl,
      filename: file.filename,
      size: file.size,
      jobId,
      zoneId,
      subZoneId,
    });
  }),
);

// ─── BATCH UPLOAD ───────────────────────────────────────────
router.post(
  "/upload-batch",
  upload.array("photos", 20),
  asyncHandler(async (req, res) => {
    const files = req.files as Express.Multer.File[];
    if (!files || files.length === 0) {
      return res.status(400).json({ error: "No photos uploaded" });
    }

    const results = files.map((f) => ({
      url: `/uploads/${f.filename}`,
      filename: f.filename,
      size: f.size,
    }));

    res.json({ photos: results, count: results.length });
  }),
);

export default router;
