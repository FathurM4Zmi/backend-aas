const express = require("express");
const router = express.Router();
const {
  getAllCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");
const { verifyToken, authorizeRoles } = require("../middleware/auth");

// GET semua kategori bisa diakses siapa saja yang sudah login
router.get("/", verifyToken, getAllCategories);

// Manajemen kategori hanya untuk admin & super_admin
router.post("/", verifyToken, authorizeRoles("admin", "super_admin"), createCategory);
router.put("/:id", verifyToken, authorizeRoles("admin", "super_admin"), updateCategory);
router.delete("/:id", verifyToken, authorizeRoles("admin", "super_admin"), deleteCategory);

module.exports = router;
