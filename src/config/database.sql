-- ============================================================
-- DATABASE: pelaporan_masyarakat
-- ============================================================

CREATE DATABASE IF NOT EXISTS pelaporan_masyarakat;
USE pelaporan_masyarakat;

-- ============================================================
-- TABLE: users
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100)  NOT NULL,
  email       VARCHAR(150)  NOT NULL UNIQUE,
  password    VARCHAR(255)  NOT NULL,
  role        ENUM('user', 'admin', 'super_admin') NOT NULL DEFAULT 'user',
  phone       VARCHAR(20)   DEFAULT NULL,
  address     TEXT          DEFAULT NULL,
  avatar      VARCHAR(255)  DEFAULT NULL,
  is_active   TINYINT(1)    NOT NULL DEFAULT 1,
  created_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: categories
-- ============================================================
CREATE TABLE IF NOT EXISTS categories (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  description TEXT         DEFAULT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- TABLE: reports  (laporan pengaduan)
-- ============================================================
CREATE TABLE IF NOT EXISTS reports (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT          NOT NULL,
  category_id  INT          DEFAULT NULL,
  title        VARCHAR(255) NOT NULL,
  description  TEXT         NOT NULL,
  location     VARCHAR(255) DEFAULT NULL,
  status       ENUM('pending', 'in_progress', 'resolved', 'rejected') NOT NULL DEFAULT 'pending',
  priority     ENUM('low', 'medium', 'high') NOT NULL DEFAULT 'medium',
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_reports_user     FOREIGN KEY (user_id)     REFERENCES users(id)      ON DELETE CASCADE,
  CONSTRAINT fk_reports_category FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- ============================================================
-- TABLE: report_images
-- ============================================================
CREATE TABLE IF NOT EXISTS report_images (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  report_id   INT          NOT NULL,
  image_url   VARCHAR(255) NOT NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_images_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE
);

-- ============================================================
-- TABLE: comments
-- ============================================================
CREATE TABLE IF NOT EXISTS comments (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  report_id   INT  NOT NULL,
  user_id     INT  NOT NULL,
  content     TEXT NOT NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_comments_report FOREIGN KEY (report_id) REFERENCES reports(id) ON DELETE CASCADE,
  CONSTRAINT fk_comments_user   FOREIGN KEY (user_id)   REFERENCES users(id)   ON DELETE CASCADE
);

-- ============================================================
-- SEED: default categories
-- ============================================================
INSERT INTO categories (name, description) VALUES
  ('Infrastruktur',   'Jalan rusak, jembatan, drainase, dll.'),
  ('Kebersihan',      'Sampah, limbah, pencemaran lingkungan'),
  ('Keamanan',        'Kriminalitas, gangguan ketertiban umum'),
  ('Pelayanan Publik','Keluhan terhadap layanan pemerintah'),
  ('Bencana Alam',    'Banjir, longsor, gempa, dll.'),
  ('Lainnya',         'Pengaduan di luar kategori yang tersedia');

-- ============================================================
-- SEED: default super admin  (password: Admin@123)
-- ============================================================
INSERT INTO users (name, email, password, role) VALUES
  ('Super Admin', 'superadmin@pelaporan.id',
   '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
   'super_admin');
