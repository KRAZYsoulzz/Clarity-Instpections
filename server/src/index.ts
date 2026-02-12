/**
 * Clarity Inspections — Server Entry
 */

import cors from "cors";
import express from "express";
import helmet from "helmet";
import path from "path";

import { errorHandler } from "./middleware/errorHandler";
import authRoutes from "./routes/auth";
import jobRoutes from "./routes/jobs";
import messageRoutes from "./routes/messages";
import photoRoutes from "./routes/photos";
import reportRoutes from "./routes/reports";

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ──────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true }));

// Static files (for uploaded images)
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// ─── Routes ─────────────────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/photos", photoRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/reports", reportRoutes);

// Health check
app.get("/health", (_, res) => {
  res.json({
    status: "ok",
    version: "2.0.0",
    timestamp: new Date().toISOString(),
  });
});

// ─── Error Handler (must be last) ───────────────────────────
app.use(errorHandler);

// ─── Start ──────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`✦ Clarity API running on port ${PORT}`);
});

export default app;
