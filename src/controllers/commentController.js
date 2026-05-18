const pool = require("../config/database");

// ─── Get Comments By Report ───────────────────────────────────────────────────
const getCommentsByReport = async (req, res) => {
  try {
    const { reportId } = req.params;

    // Pastikan laporan ada
    const [report] = await pool.query("SELECT id, user_id FROM reports WHERE id = ?", [reportId]);
    if (report.length === 0) {
      return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    }

    // User biasa hanya bisa lihat komentar laporan miliknya
    if (req.user.role === "user" && report[0].user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    const [rows] = await pool.query(
      `SELECT cm.id, cm.content, cm.created_at, cm.updated_at,
              u.id AS user_id, u.name AS user_name, u.role AS user_role, u.avatar AS user_avatar
       FROM comments cm
       LEFT JOIN users u ON cm.user_id = u.id
       WHERE cm.report_id = ?
       ORDER BY cm.created_at ASC`,
      [reportId]
    );

    return res.status(200).json({ success: true, data: rows });
  } catch (err) {
    console.error("getCommentsByReport error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Create Comment ───────────────────────────────────────────────────────────
const createComment = async (req, res) => {
  try {
    const { reportId } = req.params;
    const { content } = req.body;

    if (!content || content.trim() === "") {
      return res.status(400).json({ success: false, message: "Konten komentar wajib diisi." });
    }

    // Pastikan laporan ada
    const [report] = await pool.query("SELECT id, user_id FROM reports WHERE id = ?", [reportId]);
    if (report.length === 0) {
      return res.status(404).json({ success: false, message: "Laporan tidak ditemukan." });
    }

    // User biasa hanya bisa komentar di laporan miliknya
    if (req.user.role === "user" && report[0].user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    const [result] = await pool.query(
      "INSERT INTO comments (report_id, user_id, content) VALUES (?, ?, ?)",
      [reportId, req.user.id, content.trim()]
    );

    return res.status(201).json({
      success: true,
      message: "Komentar berhasil ditambahkan.",
      data: { id: result.insertId },
    });
  } catch (err) {
    console.error("createComment error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Update Comment ───────────────────────────────────────────────────────────
const updateComment = async (req, res) => {
  try {
    const { commentId } = req.params;
    const { content } = req.body;

    if (!content || content.trim() === "") {
      return res.status(400).json({ success: false, message: "Konten komentar wajib diisi." });
    }

    const [rows] = await pool.query("SELECT * FROM comments WHERE id = ?", [commentId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Komentar tidak ditemukan." });
    }

    const comment = rows[0];

    // Hanya pemilik komentar atau admin/super_admin yang bisa edit
    if (req.user.role === "user" && comment.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    await pool.query("UPDATE comments SET content = ? WHERE id = ?", [content.trim(), commentId]);

    return res.status(200).json({ success: true, message: "Komentar berhasil diperbarui." });
  } catch (err) {
    console.error("updateComment error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

// ─── Delete Comment ───────────────────────────────────────────────────────────
const deleteComment = async (req, res) => {
  try {
    const { commentId } = req.params;

    const [rows] = await pool.query("SELECT * FROM comments WHERE id = ?", [commentId]);
    if (rows.length === 0) {
      return res.status(404).json({ success: false, message: "Komentar tidak ditemukan." });
    }

    const comment = rows[0];

    // Hanya pemilik komentar atau admin/super_admin yang bisa hapus
    if (req.user.role === "user" && comment.user_id !== req.user.id) {
      return res.status(403).json({ success: false, message: "Akses ditolak." });
    }

    await pool.query("DELETE FROM comments WHERE id = ?", [commentId]);

    return res.status(200).json({ success: true, message: "Komentar berhasil dihapus." });
  } catch (err) {
    console.error("deleteComment error:", err);
    return res.status(500).json({ success: false, message: "Terjadi kesalahan server." });
  }
};

module.exports = { getCommentsByReport, createComment, updateComment, deleteComment };
