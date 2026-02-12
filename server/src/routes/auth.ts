/**
 * Auth Routes — Login with bcrypt password hashing
 */

import bcrypt from "bcrypt";
import { Router } from "express";
import { asyncHandler } from "../middleware/errorHandler";
import { supabase } from "../services/supabase";

const router = Router();

// ─── LOGIN ──────────────────────────────────────────────────
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password required" });
    }

    if (!supabase) {
      return res.status(503).json({ error: "Database not configured" });
    }

    const { data: user, error } = await supabase
      .from("users")
      .select("*")
      .eq("username", username)
      .single();

    if (error || !user) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    // Support both bcrypt hashed and legacy plaintext passwords
    let valid = false;
    if (user.password.startsWith("$2")) {
      // Bcrypt hash
      valid = await bcrypt.compare(password, user.password);
    } else {
      // Legacy plaintext — verify and migrate to bcrypt
      valid = user.password === password;
      if (valid) {
        const hash = await bcrypt.hash(password, 10);
        await supabase
          .from("users")
          .update({ password: hash })
          .eq("id", user.id);
        console.log(`✦ Migrated password for user: ${username}`);
      }
    }

    if (!valid) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        role: user.role || "inspector",
      },
      token: "session", // TODO: implement JWT
    });
  }),
);

// ─── REGISTER ───────────────────────────────────────────────
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const { username, password, role = "inspector" } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password required" });
    }

    if (!supabase) {
      return res.status(503).json({ error: "Database not configured" });
    }

    // Check if user exists
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("username", username)
      .single();

    if (existing) {
      return res.status(409).json({ error: "Username already taken" });
    }

    const hash = await bcrypt.hash(password, 10);

    const { data: user, error } = await supabase
      .from("users")
      .insert({ username, password: hash, role })
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: "Failed to create user" });
    }

    res.status(201).json({
      user: { id: user.id, username: user.username, role: user.role },
    });
  }),
);

export default router;
