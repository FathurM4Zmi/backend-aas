const pool = require("../config/database");

// ─── Get All Categories ───────────────────────────────────────────────────────
const getAllCategories = async (_req, res) => {
  try {
    const [rows] = await pool.query("SELECT * FROM categories ORDER BY name ASC");
    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    console.error("getAllCategories error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Create Category (admin / super_admin) ────────────────────────────────────
const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: "Nama kategori wajib diisi." });
    }

    const [result] = await pool.query(
      "INSERT INTO categories (name, description) VALUES (?, ?)",
      [name, description || null]
    );

    return res.status(201).json({
      success: true,
      message: "Kategori berhasil dibuat.",
      data: { id: result.insertId, name, description },
    });
  } catch (err) {
    console.error("createCategory error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Update Category (admin / super_admin) ────────────────────────────────────
const updateCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    const [existing] = await pool.query("SELECT id FROM categories WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Kategori tidak ditemukan." });
    }

    const fields = [];
    const values = [];

    if (name !== undefined)        { fields.push("name = ?");        values.push(name); }
    if (description !== undefined) { fields.push("description = ?"); values.push(description); }

    if (fields.length === 0) {
      return res.status(400).json({ success: false, message: "Tidak ada data yang diperbarui." });
    }

    values.push(req.params.id);
    await pool.query(`UPDATE categories SET ${fields.join(", ")} WHERE id = ?`, values);

    return res.status(200).json({ success: true, message: "Kategori berhasil diperbarui." });
  } catch (err) {
    console.error("updateCategory error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Delete Category (admin / super_admin) ────────────────────────────────────
const deleteCategory = async (req, res) => {
  try {
    const [existing] = await pool.query("SELECT id FROM categories WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Kategori tidak ditemukan." });
    }

    await pool.query("DELETE FROM categories WHERE id = ?", [req.params.id]);

    return res.status(200).json({ success: true, message: "Kategori berhasil dihapus." });
  } catch (err) {
    console.error("deleteCategory error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

module.exports = { getAllCategories, createCategory, updateCategory, deleteCategory };
