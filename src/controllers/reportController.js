const pool = require("../config/database");
const fs = require("fs");
const path = require("path");

// ─── Helper: hapus file gambar dari disk ──────────────────────────────────────
const deleteImageFile = (imageUrl) => {
  const filePath = path.join(__dirname, "../../", imageUrl);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// ─── Get All Reports ──────────────────────────────────────────────────────────
const getAllReports = async (req, res) => {
  try {
    const { page = 1, limit = 10, status = "", category_id = "", search = "", priority = "" } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);

    let whereClause = "WHERE 1=1";
    const params = [];

    // User biasa hanya melihat laporan miliknya sendiri
    if (req.user.role === "user") {
      whereClause += " AND r.user_id = ?";
      params.push(req.user.id);
    }

    if (status)      { whereClause += " AND r.status = ?";      params.push(status); }
    if (category_id) { whereClause += " AND r.category_id = ?"; params.push(category_id); }
    if (priority)    { whereClause += " AND r.priority = ?";    params.push(priority); }
    if (search) {
      whereClause += " AND (r.title LIKE ? OR r.description LIKE ?)";
      params.push(`%${search}%`, `%${search}%`);
    }

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM reports r ${whereClause}`,
      params
    );
    const total = countRows[0].total;

    const [rows] = await pool.query(
      `SELECT r.id, r.title, r.description, r.location, r.status, r.priority,
              r.created_at, r.updated_at,
              u.id AS user_id, u.name AS user_name, u.email AS user_email,
              c.id AS category_id, c.name AS category_name
       FROM reports r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN categories c ON r.category_id = c.id
       ${whereClause}
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [...params, parseInt(limit), offset]
    );

    // Ambil gambar untuk setiap laporan
    const reportIds = rows.map((r) => r.id);
    let images = [];
    if (reportIds.length > 0) {
      [images] = await pool.query(
        `SELECT report_id, id AS image_id, image_url FROM report_images WHERE report_id IN (?)`,
        [reportIds]
      );
    }

    const data = rows.map((r) => ({
      ...r,
      images: images.filter((img) => img.report_id === r.id),
    }));

    return res.status(200).json({
      success: true,
      data,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error("getAllReports error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Get Report By ID ─────────────────────────────────────────────────────────
const getReportById = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT r.id, r.title, r.description, r.location, r.status, r.priority,
              r.created_at, r.updated_at,
              u.id AS user_id, u.name AS user_name, u.email AS user_email,
              c.id AS category_id, c.name AS category_name
       FROM reports r
       LEFT JOIN users u ON r.user_id = u.id
       LEFT JOIN categories c ON r.category_id = c.id
       WHERE r.id = ?`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    }

    const report = rows[0];

    // Cek kepemilikan untuk role user
    if (req.user.role === "user" && report.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    const [images] = await pool.query(
      "SELECT id AS image_id, image_url FROM report_images WHERE report_id = ?",
      [report.id]
    );

    const [comments] = await pool.query(
      `SELECT cm.id, cm.content, cm.created_at, cm.updated_at,
              u.id AS user_id, u.name AS user_name, u.role AS user_role
       FROM comments cm
       LEFT JOIN users u ON cm.user_id = u.id
       WHERE cm.report_id = ?
       ORDER BY cm.created_at ASC`,
      [report.id]
    );

    return res.status(200).json({
      success: true,
      data: { ...report, images, comments },
    });
  } catch (err) {
    console.error("getReportById error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Create Report ────────────────────────────────────────────────────────────
const createReport = async (req, res) => {
  try {
    const { title, description, location, category_id, priority = "medium" } = req.body;

    if (!title || !description) {
      return res.status(400).json({ success: false, message: "Judul dan deskripsi wajib diisi." });
    }

    const [result] = await pool.query(
      "INSERT INTO reports (user_id, category_id, title, description, location, priority) VALUES (?, ?, ?, ?, ?, ?)",
      [req.user.id, category_id || null, title, description, location || null, priority]
    );

    const reportId = result.insertId;

    // Simpan gambar jika ada
    if (req.files && req.files.length > 0) {
      const imageValues = req.files.map((file) => [reportId, `/upload/${file.filename}`]);
      await pool.query("INSERT INTO report_images (report_id, image_url) VALUES ?", [imageValues]);
    }

    return res.status(201).json({
      success: true,
      message: "Laporan berhasil dibuat.",
      data: { id: reportId },
    });
  } catch (err) {
    console.error("createReport error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Update Report ────────────────────────────────────────────────────────────
const updateReport = async (req, res) => {
  try {
    const [existing] = await pool.query("SELECT * FROM reports WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    }

    const report = existing[0];

    // User hanya bisa edit laporan miliknya sendiri dan hanya saat status pending
    if (req.user.role === "user") {
      if (report.user_id !== req.user.id) {
        return res.status(403).json({ success: false, message: "Akses ditolak." });
      }
      if (report.status !== "pending") {
        return res.status(400).json({ success: false, message: "Laporan yang sudah diproses tidak dapat diedit." });
      }
    }

    const { title, description, location, category_id, priority, status } = req.body;

    const fields = [];
    const values = [];

    if (title !== undefined)       { fields.push("title = ?");       values.push(title); }
    if (description !== undefined) { fields.push("description = ?"); values.push(description); }
    if (location !== undefined)    { fields.push("location = ?");    values.push(location); }
    if (category_id !== undefined) { fields.push("category_id = ?"); values.push(category_id); }
    if (priority !== undefined)    { fields.push("priority = ?");    values.push(priority); }

    // Hanya admin/super_admin yang bisa ubah status
    if (status !== undefined && req.user.role !== "user") {
      fields.push("status = ?");
      values.push(status);
    }

    if (fields.length > 0) {
      values.push(req.params.id);
      await pool.query(`UPDATE reports SET ${fields.join(", ")} WHERE id = ?`, values);
    }

    // Tambah gambar baru jika ada
    if (req.files && req.files.length > 0) {
      const imageValues = req.files.map((file) => [parseInt(req.params.id), `/upload/${file.filename}`]);
      await pool.query("INSERT INTO report_images (report_id, image_url) VALUES ?", [imageValues]);
    }

    return res.status(200).json({ success: true, message: "Laporan berhasil diperbarui." });
  } catch (err) {
    console.error("updateReport error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Delete Report ────────────────────────────────────────────────────────────
const deleteReport = async (req, res) => {
  try {
    const [existing] = await pool.query("SELECT * FROM reports WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    }

    const report = existing[0];

    // User hanya bisa hapus laporan miliknya sendiri
    if (req.user.role === "user" && report.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    // Hapus file gambar dari disk
    const [images] = await pool.query("SELECT image_url FROM report_images WHERE report_id = ?", [req.params.id]);
    images.forEach((img) => deleteImageFile(img.image_url));

    await pool.query("DELETE FROM reports WHERE id = ?", [req.params.id]);

    return res.status(200).json({ success: true, message: "Laporan berhasil dihapus." });
  } catch (err) {
    console.error("deleteReport error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Delete Report Image ──────────────────────────────────────────────────────
const deleteReportImage = async (req, res) => {
  try {
    const { reportId, imageId } = req.params;

    const [rows] = await pool.query(
      "SELECT ri.*, r.user_id FROM report_images ri JOIN reports r ON ri.report_id = r.id WHERE ri.id = ? AND ri.report_id = ?",
      [imageId, reportId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Gambar tidak ditemukan." });
    }

    const image = rows[0];

    if (req.user.role === "user" && image.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    deleteImageFile(image.image_url);
    await pool.query("DELETE FROM report_images WHERE id = ?", [imageId]);

    return res.status(200).json({ success: true, message: "Gambar berhasil dihapus." });
  } catch (err) {
    console.error("deleteReportImage error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Update Report Status (admin / super_admin) ───────────────────────────────
const updateReportStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const validStatuses = ["pending", "in_progress", "resolved", "rejected"];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Status tidak valid." });
    }

    const [existing] = await pool.query("SELECT id FROM reports WHERE id = ?", [req.params.id]);
    if (existing.length === 0) {
      return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    }

    await pool.query("UPDATE reports SET status = ? WHERE id = ?", [status, req.params.id]);

    return res.status(200).json({ success: true, message: "Status laporan berhasil diperbarui." });
  } catch (err) {
    console.error("updateReportStatus error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Get Report Statistics (admin / super_admin) ──────────────────────────────
const getReportStats = async (req, res) => {
  try {
    const [statusStats] = await pool.query(
      "SELECT status, COUNT(*) AS total FROM reports GROUP BY status"
    );
    const [categoryStats] = await pool.query(
      `SELECT c.name AS category, COUNT(r.id) AS total
       FROM reports r
       LEFT JOIN categories c ON r.category_id = c.id
       GROUP BY r.category_id, c.name`
    );
    const [totalRow] = await pool.query("SELECT COUNT(*) AS total FROM reports");

    return res.status(200).json({
      success: true,
      data: {
        total: totalRow[0].total,
        by_status: statusStats,
        by_category: categoryStats,
      },
    });
  } catch (err) {
    console.error("getReportStats error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

module.exports = {
  getAllReports,
  getReportById,
  createReport,
  updateReport,
  deleteReport,
  deleteReportImage,
  updateReportStatus,
  getReportStats,
};
