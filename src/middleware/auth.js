const jwt = require("jsonwebtoken");
require("dotenv").config();

/**
 * Middleware: verifikasi JWT token dari header Authorization
 */
const verifyToken = (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ success: false, message: "Token tidak ditemukan. Akses ditolak." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // { id, email, role }
    next();
  } catch (err) {
    return res.status(403).json({ success: false, message: "Token tidak valid atau sudah kadaluarsa." });
  }
};

/**
 * Middleware factory: batasi akses berdasarkan role
 * @param  {...string} roles - role yang diizinkan
 */
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Hanya ${roles.join(" / ")} yang diizinkan.`,
      });
    }
    next();
  };
};

module.exports = { verifyToken, authorizeRoles };
