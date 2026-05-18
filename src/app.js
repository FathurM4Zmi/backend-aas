const express = require("express");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const authRoutes     = require("./routes/authRoutes");
const userRoutes     = require("./routes/userRoutes");
const reportRoutes   = require("./routes/reportRoutes");
const commentRoutes  = require("./routes/commentRoutes");
const categoryRoutes = require("./routes/categoryRoutes");

const app = express();

// ─── Global Middleware ────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Sajikan folder upload sebagai static files
app.use("/upload", express.static(path.join(__dirname, "../upload")));

// ─── Routes ───────────────────────────────────────────────────────────────────
app.use("/api/auth",       authRoutes);
app.use("/api/users",      userRoutes);
app.use("/api/reports",    reportRoutes);
app.use("/api/categories", categoryRoutes);

// Komentar sebagai nested route di bawah laporan
app.use("/api/reports/:reportId/comments", commentRoutes);

// ─── Health Check ─────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  res.status(200).json({ success: true, message: "Server berjalan dengan baik.", timestamp: new Date() });
});

// ─── 404 Handler ─────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Endpoint tidak ditemukan." });
});

// ─── Global Error Handler ─────────────────────────────────────────────────────
app.use((err, _req, res, _next) => {
  console.error("Unhandled error:", err);
  const status = err.status || 500;
  res.status(status).json({ success: false, message: err.message || "Terjadi kesalahan server." });
});

module.exports = app;
