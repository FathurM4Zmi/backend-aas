const bcrypt = require("bcrypt");
const pool = require("../config/database");

// ─── Get All Users (super_admin) ──────────────────────────────────────────────
const getAllUsers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search = "", role = "" } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = "WHERE 1=1";
    const params = [];

    if (search) {
      whereClause += " AND (name LIKE ? OR email LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }
    if (role) {
      whereClause += " AND role = ?";
      params.push(role);
    }

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM users ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT id, name, email, role, phone, address, avatar, is_active, created_at
       FROM users ${whereClause}
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    return res.status(200).json({
      success: true,
      data: rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getAllUsers error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Get User By ID ───────────────────────────────────────────────────────────
const getUserById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      "SELECT id, name, email, role, phone, address, avatar, is_active, created_at FROM users WHERE id = ?",
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan." });
    }

    return res.status(200).json({ success: true, data: rows[0] });
  } catch (err) {
    console.error("getUserById error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Create User (super_admin) ────────────────────────────────────────────────
const createUser = async (req, res) => {
  try {
    const { name, email, password, role = "user", phone, address } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Nama, email, dan password wajib diisi." });
    }

    const validRoles = ["user", "admin", "super_admin"];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ success: false, message: "Role tidak valid." });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ success: false, message: "Email sudah terdaftar." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      "INSERT INTO users (name, email, password, role, phone, address) VALUES (?, ?, ?, ?, ?, ?)",
      [name, email, hashedPassword, role, phone || null, address || null]
    );

    return res.status(201).json({
      success: true,
      message: "User berhasil dibuat.",
      data: { id: result.insertId, name, email, role },
    });
  } catch (err) {
    console.error("createUser error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Update User (super_admin) ────────────────────────────────────────────────
const updateUser = async (req, res) => {
  try {
    const { name, email, role, phone, address, is_active } = req.body;

    const [existing] = await pool.query("SELECT id FROM users WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan." });
    }

    const fields = [];
    const values = [];

    if (name !== undefined)      { fields.push("name = ?");      values.push(name); }
    if (email !== undefined)     { fields.push("email = ?");     values.push(email); }
    if (role !== undefined)      { fields.push("role = ?");      values.push(role); }
    if (phone !== undefined)     { fields.push("phone = ?");     values.push(phone); }
    if (address !== undefined)   { fields.push("address = ?");   values.push(address); }
    if (is_active !== undefined) { fields.push("is_active = ?"); values.push(is_active); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: "Tidak ada data yang diperbarui." });
    }

    values.push(req.params.id);
    await pool.query(`UPDATE users SET ${fields.join(", ")} WHERE id = ?`, values);

    return res.status(200).json({ success: true, message: "User berhasil diperbarui." });
  } catch (err) {
    console.error("updateUser error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Delete User (super_admin) ────────────────────────────────────────────────
const deleteUser = async (req, res) => {
  try {
    const [existing] = await pool.query("SELECT id FROM users WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan." });
    }

    await pool.query("DELETE FROM users WHERE id = ?", [req.params.id]);

    return res.status(200).json({ success: true, message: "User berhasil dihapus." });
  } catch (err) {
    console.error("deleteUser error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Reset Password (super_admin) ─────────────────────────────────────────────
const resetUserPassword = async (req, res) => {
  try {
    const { new_password } = req.body;

    if (!new_password) {
      return res.status(400).json({ success: false, message: "Password baru wajib diisi." });
    }

    const [existing] = await pool.query("SELECT id FROM users WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "User tidak ditemukan." });
    }

    const hashed = await bcrypt.hash(new_password, 10);
    await pool.query("UPDATE users SET password = ? WHERE id = ?", [hashed, req.params.id]);

    return res.status(200).json({ success: true, message: "Password user berhasil direset." });
  } catch (err) {
    console.error("resetUserPassword error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

module.exports = { getAllUsers, getUserById, createUser, updateUser, deleteUser, resetUserPassword };
