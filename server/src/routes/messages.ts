/**
 * Message Routes — Chat endpoints
 */

import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { supabase } from "../services/supabase";

const router = Router();

// ─── GET MESSAGES ───────────────────────────────────────────
router.get(
  "/",
  asyncHandler(async (req, res) => {
    if (!supabase) return res.json({ messages: [] });

    const { data, error } = await supabase
      .from("messages")
      .select("*")
      .order("created_at", { ascending: true });

    if (error)
      return res.status(500).json({ error: "Failed to fetch messages" });

    res.json({ messages: data || [] });
  }),
);

// ─── SEND MESSAGE ───────────────────────────────────────────
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { text, sender, jobId } = req.body;

    if (!text || !sender) {
      return res.status(400).json({ error: "Text and sender required" });
    }

    if (!supabase)
      return res.status(503).json({ error: "Database not configured" });

    const { data, error } = await supabase
      .from("messages")
      .insert({ text, sender, job_id: jobId })
      .select()
      .single();

    if (error) return res.status(500).json({ error: "Failed to send message" });

    res.status(201).json({ message: data });
  }),
);

export default router;
