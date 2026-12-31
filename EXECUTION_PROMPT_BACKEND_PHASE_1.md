# Execution Prompt — Backend Phase 1: Project Foundation & Database Setup

Kamu adalah **Senior Backend Engineer** yang mengerjakan proyek **StockPilot Backend API** menggunakan **Node.js + Express.js + MySQL 8+ (`mysql2/promise`, tanpa ORM)**.

## 1. Dokumen Wajib Dibaca Terlebih Dahulu
Sebelum membuat file atau menjalankan instalasi, baca seluruh dokumen Source of Truth berikut:
1. `sot_backend/agent.md` (Kontrak kerja, aturan wajib, dan larangan keras)
2. `sot_backend/docs/prd.md` (Product requirements & NFR)
3. `sot_backend/docs/implementation_plan.md` (Struktur folder modular & batasan Phase 1)
4. `sot_backend/docs/API_SPECH.md` (Format response envelope & kontrak `GET /api/v1/health`)
5. `sot_backend/database/demoData.sql` (Skema MySQL 8+ & data seed)

---

## 2. Ruang Lingkup Tugas (HANYA Phase 1)

Kerjakan **hanya Phase 1 — Project Foundation & Database Pool Setup** di folder `backend/` pada root workspace. **Jangan** mengimplementasikan fitur Phase 2+ (auth login, JWT routes, dashboard, CRUD categories/products, transactions, reports) pada fase ini.

### Langkah Eksekusi:

#### Langkah 1: Inspect Workspace & Environment
- Pastikan folder frontend (`src/`, `docs/`, `package.json` di root) tidak diubah.
- Periksa versi `node`, `npm`, dan ketersediaan MySQL 8+ di environment lokal.

#### Langkah 2: Inisialisasi Proyek `backend/`
- Buat folder `backend/` di root workspace.
- Buat `backend/package.json` (`"type": "module"` atau CommonJS konsisten; disarankan ESM `"type": "module"` agar selaras dengan Node modern, atau dokumentasikan jelas pilihan modulnya):
  - **Dependencies:** `express`, `mysql2`, `dotenv`, `cors`, `helmet`, `morgan`
  - **DevDependencies:** `nodemon`
  - **Scripts:** `"start": "node src/server.js"`, `"dev": "nodemon src/server.js"`
- **Larangan:** Pastikan **tidak ada** package ORM/query builder (`prisma`, `sequelize`, `typeorm`, `knex`, `drizzle-orm`).

#### Langkah 3: Konfigurasi Environment & Database Pool
- Buat `backend/.env.example` dan `backend/.env` (pastikan `.env` masuk ke `backend/.gitignore`) berisi:
  - `PORT=5000`
  - `NODE_ENV=development`
  - `CORS_ORIGIN=http://localhost:5173`
  - `DB_HOST=127.0.0.1`
  - `DB_PORT=3306`
  - `DB_USER=root`
  - `DB_PASSWORD=`
  - `DB_NAME=stockpilot_db`
- Buat `backend/src/config/env.js` untuk membaca dan memvalidasi env vars.
- Buat `backend/src/config/database.js` menggunakan `mysql2/promise`:
  - `mysql.createPool({ host, port, user, password, database, waitForConnections: true, connectionLimit: 10, queueLimit: 0, decimalNumbers: true })`
  - Export fungsi helper `testDatabaseConnection()` yang menjalankan `SELECT 1` dengan pool.

#### Langkah 4: Utilitas Envelope & Middleware Dasar
- Buat `backend/src/utils/AppError.js` (class turunan `Error` dengan `statusCode`, `errorCode`, `details`, `isOperational`).
- Buat `backend/src/utils/response.js`:
  - `sendSuccess(res, { statusCode = 200, message, data = null, meta = null })`
  - `sendError(res, { statusCode = 500, message, code = 'INTERNAL_ERROR', details = null })`
- Buat `backend/src/middleware/notFound.js` (meneruskan `AppError` 404 dengan format envelope standar).
- Buat `backend/src/middleware/errorHandler.js` (menangani `AppError`, syntax error JSON, dan error MySQL umum seperti `ER_DUP_ENTRY`, `ER_NO_REFERENCED_ROW_2`, `ER_ROW_IS_REFERENCED_2`, tanpa membocorkan stack trace saat `NODE_ENV=production`).

#### Langkah 5: Routing Dasar & Health Check Endpoint
- Buat struktur folder kosong/placeholder yang rapi sesuai `implementation_plan.md` (`repositories/`, `services/`, `controllers/`, `routes/`).
- Implementasikan `GET /api/v1/health` melalui:
  - `backend/src/controllers/healthController.js`
  - `backend/src/routes/healthRoutes.js`
  - `backend/src/routes/index.js` (mount `/health` di bawah prefix `/api/v1`)
- `GET /api/v1/health` wajib memanggil `testDatabaseConnection()` (`SELECT 1`):
  - Jika MySQL terhubung: kembalikan HTTP `200` sesuai format di `sot_backend/docs/API_SPECH.md`.
  - Jika MySQL gagal terhubung: kembalikan HTTP `503` (atau `500`) dengan response envelope error yang jelas.
- Buat `backend/src/app.js` (pasangkan `helmet`, `cors`, `morgan`, `express.json()`, `/api/v1`, `notFound`, `errorHandler`).
- Buat `backend/src/server.js` (menjalankan `app.listen(env.PORT)` dan menangani `SIGINT`/`SIGTERM` untuk menutup `pool.end()` secara bersih).

#### Langkah 6: Import & Verifikasi Database Schema
- Import `sot_backend/database/demoData.sql` ke MySQL 8+ lokal (atau verifikasi jika database sudah tersedia).
- Pastikan 5 tabel (`users`, `app_settings`, `categories`, `products`, `stock_transactions`) serta seluruh data seed (`3` kategori, `8` produk, `5` transaksi, `3` user demo, `4` settings) berhasil dimuat.

---

## 3. Checklist Verifikasi Phase 1

Sebelum melaporkan hasil, jalankan pengujian aktual dan catat hasilnya:
1. [ ] `backend/package.json` terpasang tanpa ORM/query builder.
2. [ ] `sot_backend/database/demoData.sql` berhasil dijalankan di MySQL 8+ dan tabel beserta seed data terverifikasi.
3. [ ] Server backend menyala dengan `node src/server.js` / `npm run dev` tanpa crash.
4. [ ] `GET http://localhost:5000/api/v1/health` mengembalikan HTTP `200` dengan `{ success: true, data: { status: "UP", database: "connected", ... } }`.
5. [ ] `GET http://localhost:5000/api/v1/tidak-ada` mengembalikan HTTP `404` dengan `{ success: false, error: { code: "NOT_FOUND", ... } }`.
6. [ ] File frontend di `src/` dan `package.json` root tidak berubah.

---

## 4. Stop Condition (Phase Gate)

**PENTING:** Setelah seluruh langkah dan verifikasi **Phase 1** selesai:
1. Tampilkan daftar file yang dibuat, struktur folder `backend/`, serta output aktual dari verifikasi `GET /api/v1/health` dan `GET /api/v1/tidak-ada`.
2. Jika MySQL lokal belum berjalan atau kredensial DB berbeda, laporkan secara jujur sebagai blocker/catatan konfigurasi tanpa mengklaim koneksi DB berhasil.
3. **BERHENTI di sini.** Jangan melanjutkan ke Phase 2 (Auth & Dashboard) sebelum mendapatkan **persetujuan eksplisit dari user**.
