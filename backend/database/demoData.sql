-- ============================================================================
-- StockPilot Inventory System - MySQL 8+ Schema & Demo Seed Data
-- Source: src/data/mockData.js & docs/SOT.md
-- Engine: MySQL 8.0+ (InnoDB, utf8mb4_unicode_ci)
-- Note  : Seluruh nama kolom menghindari SQL reserved keywords.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS stockpilot_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE stockpilot_db;

SET NAMES utf8mb4;

-- ============================================================================
-- 1. TABLE: users (Operasional Autentikasi & Hak Akses)
-- ============================================================================
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(20) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  user_role ENUM('Admin', 'Petugas Gudang') NOT NULL DEFAULT 'Petugas Gudang',
  avatar_initials VARCHAR(5) NOT NULL DEFAULT 'PG',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_active (user_role, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 2. TABLE: app_settings (Konfigurasi Workspace & Sistem)
-- ============================================================================
CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(100) NOT NULL,
  setting_value VARCHAR(255) NOT NULL,
  description VARCHAR(255) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. TABLE: categories (Master Kategori Barang)
-- Catatan: Field `total` pada frontend dihitung secara dinamis via COUNT(products.id)
-- ============================================================================
CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(20) NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_categories_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. TABLE: products (Master Data Barang)
-- ============================================================================
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(20) NOT NULL,
  category_id VARCHAR(20) NOT NULL,
  name VARCHAR(150) NOT NULL,
  unit VARCHAR(30) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  min_stock INT NOT NULL DEFAULT 0,
  price DECIMAL(15, 2) NOT NULL DEFAULT 0.00,
  location VARCHAR(100) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_products_category_id (category_id),
  KEY idx_products_name (name),
  KEY idx_products_stock_min (stock, min_stock),
  CONSTRAINT fk_products_category
    FOREIGN KEY (category_id) REFERENCES categories (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT chk_products_stock_non_negative CHECK (stock >= 0),
  CONSTRAINT chk_products_min_stock_non_negative CHECK (min_stock >= 0),
  CONSTRAINT chk_products_price_non_negative CHECK (price >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. TABLE: stock_transactions (Riwayat Barang Masuk & Barang Keluar)
-- ============================================================================
CREATE TABLE IF NOT EXISTS stock_transactions (
  id VARCHAR(20) NOT NULL,
  transaction_type ENUM('Masuk', 'Keluar') NOT NULL,
  product_id VARCHAR(20) NOT NULL,
  item_name VARCHAR(150) NOT NULL,
  qty INT NOT NULL,
  transaction_date DATE NOT NULL,
  person_name VARCHAR(100) NOT NULL,
  note VARCHAR(255) NULL,
  created_by VARCHAR(20) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_transactions_type (transaction_type),
  KEY idx_transactions_date (transaction_date),
  KEY idx_transactions_product_id (product_id),
  KEY idx_transactions_created_by (created_by),
  CONSTRAINT fk_transactions_product
    FOREIGN KEY (product_id) REFERENCES products (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_transactions_user
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT chk_transactions_qty_positive CHECK (qty > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- SEED DATA: users
-- ============================================================================
INSERT INTO users (id, full_name, email, password_hash, user_role, avatar_initials, is_active)
VALUES
  ('USR-001', 'Alba Billy', 'admin@stockpilot.id', 'BCRYPT_HASH_PENDING_SEED_DEMO123', 'Admin', 'AB', 1),
  ('USR-002', 'Petugas Gudang', 'petugas@stockpilot.id', 'BCRYPT_HASH_PENDING_SEED_DEMO123', 'Petugas Gudang', 'PG', 1),
  ('USR-003', 'Nadia Putri', 'nadia@stockpilot.id', 'BCRYPT_HASH_PENDING_SEED_DEMO123', 'Petugas Gudang', 'NP', 1)
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  user_role = VALUES(user_role),
  avatar_initials = VALUES(avatar_initials),
  is_active = VALUES(is_active);

-- ============================================================================
-- SEED DATA: app_settings
-- ============================================================================
INSERT INTO app_settings (setting_key, setting_value, description)
VALUES
  ('workspace_name', 'Gudang Utama', 'Nama workspace aktif yang tampil pada sidebar frontend'),
  ('workspace_subtitle', 'Persediaan operasional', 'Subjudul workspace aktif pada sidebar frontend'),
  ('default_currency', 'IDR', 'Mata uang default untuk nilai persediaan dan harga satuan'),
  ('restock_target_multiplier', '2', 'Pengali batas minimum stok untuk rekomendasi pengisian ulang')
ON DUPLICATE KEY UPDATE
  setting_value = VALUES(setting_value),
  description = VALUES(description);

-- ============================================================================
-- SEED DATA: categories
-- ============================================================================
INSERT INTO categories (id, name, description)
VALUES
  ('KAT-01', 'ATK', 'Alat tulis dan kebutuhan administrasi'),
  ('KAT-02', 'Elektronik', 'Perangkat dan aksesoris elektronik'),
  ('KAT-03', 'Perlengkapan', 'Perlengkapan operasional harian')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description);

-- ============================================================================
-- SEED DATA: products
-- ============================================================================
INSERT INTO products (id, category_id, name, unit, stock, min_stock, price, location)
VALUES
  ('BRG-001', 'KAT-01', 'Kertas A4 80 gsm', 'Rim', 42, 15, 58000.00, 'Rak A-01'),
  ('BRG-002', 'KAT-02', 'Tinta Printer Hitam', 'Botol', 8, 10, 92000.00, 'Rak B-03'),
  ('BRG-003', 'KAT-01', 'Pulpen Gel Biru', 'Pak', 64, 20, 32000.00, 'Rak A-02'),
  ('BRG-004', 'KAT-02', 'Mouse Wireless', 'Pcs', 17, 8, 125000.00, 'Rak C-01'),
  ('BRG-005', 'KAT-03', 'Map Folder Plastik', 'Pak', 5, 12, 27000.00, 'Rak A-04'),
  ('BRG-006', 'KAT-01', 'Buku Catatan A5', 'Pcs', 31, 10, 18000.00, 'Rak A-03'),
  ('BRG-007', 'KAT-02', 'Kabel HDMI 2m', 'Pcs', 12, 5, 45000.00, 'Rak C-02'),
  ('BRG-008', 'KAT-03', 'Cairan Pembersih', 'Botol', 0, 6, 24000.00, 'Rak D-01')
ON DUPLICATE KEY UPDATE
  category_id = VALUES(category_id),
  name = VALUES(name),
  unit = VALUES(unit),
  stock = VALUES(stock),
  min_stock = VALUES(min_stock),
  price = VALUES(price),
  location = VALUES(location);

-- ============================================================================
-- SEED DATA: stock_transactions
-- ============================================================================
INSERT INTO stock_transactions (id, transaction_type, product_id, item_name, qty, transaction_date, person_name, note, created_by)
VALUES
  ('TRX-1028', 'Masuk', 'BRG-001', 'Kertas A4 80 gsm', 20, '2026-10-16', 'Nadia Putri', 'Pembelian rutin', 'USR-003'),
  ('TRX-1027', 'Keluar', 'BRG-002', 'Tinta Printer Hitam', 4, '2026-10-16', 'Rizky Maulana', 'Kebutuhan divisi', 'USR-002'),
  ('TRX-1026', 'Masuk', 'BRG-004', 'Mouse Wireless', 10, '2026-10-15', 'Nadia Putri', 'Restock', 'USR-003'),
  ('TRX-1025', 'Keluar', 'BRG-005', 'Map Folder Plastik', 7, '2026-10-14', 'Dimas Pratama', 'Permintaan kantor', 'USR-002'),
  ('TRX-1024', 'Masuk', 'BRG-006', 'Buku Catatan A5', 15, '2026-10-13', 'Nadia Putri', 'Pembelian rutin', 'USR-003')
ON DUPLICATE KEY UPDATE
  transaction_type = VALUES(transaction_type),
  product_id = VALUES(product_id),
  item_name = VALUES(item_name),
  qty = VALUES(qty),
  transaction_date = VALUES(transaction_date),
  person_name = VALUES(person_name),
  note = VALUES(note),
  created_by = VALUES(created_by);
