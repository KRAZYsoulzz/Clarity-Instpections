/**
 * Report Routes — Triggers PDF generation
 *
 * Uses the carried-over report_generator.js from the original project.
 */

import { Router } from "express";
import path from "path";
import { asyncHandler } from "../middleware/errorHandler";
import { supabase } from "../services/supabase";

// Import the original report generator (carried over as-is)
const { generateReport } = require(
  path.join(__dirname, "..", "..", "report_generator.js"),
);

const router = Router();

// ─── GENERATE REPORT ────────────────────────────────────────
router.post(
  "/:jobId/generate",
  asyncHandler(async (req, res) => {
    const { jobId } = req.params;

    if (!supabase) {
      return res.status(503).json({ error: "Database not configured" });
    }

    // Fetch job data
    const { data: job, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", jobId)
      .single();

    if (error || !job) {
      return res.status(404).json({ error: "Job not found" });
    }

    // Generate PDF
    const outputPath = path.join(
      __dirname,
      "..",
      "..",
      "uploads",
      `report-${jobId}.pdf`,
    );

    try {
      await generateReport(job, outputPath, supabase);

      // Upload to Supabase Storage
      const storagePath = `reports/report-${jobId}.pdf`;
      const fs = require("fs");
      const fileBuffer = fs.readFileSync(outputPath);

      const { error: uploadError } = await supabase.storage
        .from("inspection-reports")
        .upload(storagePath, fileBuffer, {
          contentType: "application/pdf",
          upsert: true,
        });

      let publicUrl = `/uploads/report-${jobId}.pdf`;
      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from("inspection-reports")
          .getPublicUrl(storagePath);
        publicUrl = urlData.publicUrl;
      }

      res.json({
        success: true,
        url: publicUrl,
        localPath: outputPath,
      });
    } catch (e: any) {
      console.error("Report generation failed:", e);
      res
        .status(500)
        .json({ error: "Report generation failed", details: e.message });
    }
  }),
);

export default router;
