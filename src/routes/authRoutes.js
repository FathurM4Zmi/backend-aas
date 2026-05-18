const express = require("express");
const router = express.Router();
const { register, login, getProfile, updateProfile, changePassword } = require("../controllers/authController");
const { verifyToken } = require("../middleware/auth");
const upload = require("../middleware/upload");

// Public
router.post("/register", register);
router.post("/login", login);

// Protected
router.get("/profile", verifyToken, getProfile);
router.put("/profile", verifyToken, upload.single("avatar"), updateProfile);
router.put("/change-password", verifyToken, changePassword);

module.exports = router;
