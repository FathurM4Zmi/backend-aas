const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
  resetUserPassword,
} = require("../controllers/userController");
const { verifyToken, authorizeRoles } = require("../middleware/auth");

// Semua route di sini hanya untuk super_admin
router.use(verifyToken, authorizeRoles("super_admin"));

router.get("/", getAllUsers);
router.get("/:id", getUserById);
router.post("/", createUser);
router.put("/:id", updateUser);
router.delete("/:id", deleteUser);
router.put("/:id/reset-password", resetUserPassword);

module.exports = router;
