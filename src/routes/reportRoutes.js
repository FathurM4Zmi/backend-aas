const express = require("express");
const router = express.Router();
const {
  getAllReports,
  getReportById,
  createReport,
  updateReport,
  deleteReport,
  deleteReportImage,
  updateReportStatus,
  getReportStats,
} = require("../controllers/reportController");
const { verifyToken, authorizeRoles } = require("../middleware/auth");
const upload = require("../middleware/upload");

// Semua route memerlukan autentikasi
router.use(verifyToken);

// Statistik (admin & super_admin)
router.get("/stats", authorizeRoles("admin", "super_admin"), getReportStats);

// CRUD laporan
router.get("/", getAllReports);
router.get("/:id", getReportById);
router.post("/", upload.array("images", 5), createReport);
router.put("/:id", upload.array("images", 5), updateReport);
router.delete("/:id", deleteReport);

// Hapus gambar spesifik dari laporan
router.delete("/:reportId/images/:imageId", deleteReportImage);

// Update status (admin & super_admin)
router.patch("/:id/status", authorizeRoles("admin", "super_admin"), updateReportStatus);

module.exports = router;
