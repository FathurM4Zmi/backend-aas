const app = require("./app");
const pool = require("./config/database");
require("dotenv").config();

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    // Test koneksi database
    const conn = await pool.getConnection();
    console.log("✅ Koneksi database berhasil.");
    conn.release();

    app.listen(PORT, () => {
      console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
      console.log(`📋 API Docs tersedia di http://localhost:${PORT}/api/health`);
    });
  } catch (err) {
    console.error("❌ Gagal terhubung ke database:", err.message);
    process.exit(1);
  }
};

startServer();
