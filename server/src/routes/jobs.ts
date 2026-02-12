/**
 * Job Routes — CRUD with validation
 */

import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { supabase } from "../services/supabase";

const router = Router();

// ─── GET ALL JOBS ───────────────────────────────────────────
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { assignedTo } = req.query;

    if (!supabase) {
      return res.json({ jobs: [] });
    }

    let query = supabase
      .from("jobs")
      .select("*")
      .order("created_at", { ascending: false });

    if (assignedTo) {
      query = query.eq("assigned_to", assignedTo);
    }

    const { data, error } = await query;

    if (error) {
      return res.status(500).json({ error: "Failed to fetch jobs" });
    }

    res.json({ jobs: data || [] });
  }),
);

// ─── GET SINGLE JOB ────────────────────────────────────────
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    if (!supabase) {
      return res.status(503).json({ error: "Database not configured" });
    }

    const { data, error } = await supabase
      .from("jobs")
      .select("*")
      .eq("id", req.params.id)
      .single();

    if (error || !data) {
      return res.status(404).json({ error: "Job not found" });
    }

    res.json({ job: data });
  }),
);

// ─── CREATE JOB ─────────────────────────────────────────────
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const {
      address,
      claimNumber,
      homeownerName,
      jobType,
      assignedTo,
      ...rest
    } = req.body;

    if (!address) {
      return res.status(400).json({ error: "Address is required" });
    }

    if (!supabase) {
      return res.status(503).json({ error: "Database not configured" });
    }

    const { data, error } = await supabase
      .from("jobs")
      .insert({
        address,
        claim_number: claimNumber,
        homeowner_name: homeownerName,
        job_type: jobType || "Wind / Hail",
        assigned_to: assignedTo,
        status: "new",
        items: [],
        ...rest,
      })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: "Failed to create job" });
    }

    res.status(201).json({ job: data });
  }),
);

// ─── UPDATE JOB ─────────────────────────────────────────────
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    if (!supabase) {
      return res.status(503).json({ error: "Database not configured" });
    }

    const { data, error } = await supabase
      .from("jobs")
      .update({ ...req.body, updated_at: new Date().toISOString() })
      .eq("id", req.params.id)
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: "Failed to update job" });
    }

    res.json({ job: data });
  }),
);

// ─── DELETE JOB ─────────────────────────────────────────────
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    if (!supabase) {
      return res.status(503).json({ error: "Database not configured" });
    }

    const { error } = await supabase
      .from("jobs")
      .delete()
      .eq("id", req.params.id);

    if (error) {
      return res.status(500).json({ error: "Failed to delete job" });
    }

    res.json({ success: true });
  }),
);

export default router;
