# 0097_CekFakta_PWS

# CekFakta API (Backend REST API)

Backend REST API untuk **CekFakta**, aplikasi pengajuan dan verifikasi klaim berita/informasi. Mendukung autentikasi **JWT**, kontrol akses berbasis peran (**RBAC** `USER` & `ADMIN`), pengelolaan kategori berita, pengajuan klaim beserta unggahan bukti (`multipart/form-data`), pencarian/filter (`?q=`), validasi hasil verifikasi (`confidenceScore`), dan dokumentasi **Swagger UI / OpenAPI**. Dibuat dengan **Node.js**, **Express**, **Sequelize**, dan **PostgreSQL** untuk mata kuliah **Pengembangan Web Service 2026**.

- **Mahasiswa:** Rayhan Fatih Ramadhani (NIM `20240140097`)
- **Repositori Backend:** `0097_CekFakta_API`
- **Repositori Mobile (Android):** `0097_CekFakta`
- **Live API (Vercel):** `https://<project-kamu>.vercel.app`
- **Swagger UI:** `https://<project-kamu>.vercel.app/api-docs`
- **ERD:** [Google Docs](<link-gdocs-erd>)
- **Use Case Diagram:** [Google Docs](<link-gdocs-usecase>)

---

## 1. Ringkasan Fitur & Endpoint

| No | Modul | Endpoint | Metode | Akses |
| :-: | :--- | :--- | :--- | :--- |
| 1 | Health Check | `/health` | `GET` | Publik |
| 2 | Dokumentasi API (Swagger UI) | `/api-docs` | `GET` | Publik |
| 3 | Register, Login & Refresh Token | `/api/auth/*` | `POST` | Publik / Token |
| 4 | Profil Aktif | `/api/auth/me` | `GET` | Login |
| 5 | Kategori Berita | `/api/categories` | `GET`, `POST` | `GET` Publik, `POST` `ADMIN` |
| 6 | Klaim & Pencarian (`?q=`) | `/api/claims` | `GET`, `POST` | Login (`POST` `multipart/form-data`) |
| 7 | Detail & Riwayat Klaim | `/api/claims/:id`, `/api/claims/mine` | `GET` | Login |
| 8 | Moderasi & Verifikasi Klaim | `/api/claims/:id/status` | `PATCH` | `ADMIN` |

Endpoint terproteksi menggunakan header `Authorization: Bearer <accessToken>`. Detail skema request/response tersedia di `/api-docs`.

### Aturan Validasi & Bisnis Utama

| Kode | Aturan | Keterangan |
| :-: | :--- | :--- |
| V-01 | RBAC `USER` / `ADMIN` | Endpoint moderasi & tambah kategori menolak `USER` (`403`). |
| V-02 | Rentang `confidenceScore` | Harus berada di `0.0 - 1.0` (di luar rentang mengembalikan `400`). |
| V-03 | Upload Bukti Screenshot | Menggunakan `Multer` (`multipart/form-data`, field `screenshot`). |
| V-04 | Pencarian & Filter | Mendukung parameter `?q=` serta filter status/kategori. |

---

## 2. Status Pengembangan

**Legenda:** ✅ Selesai | 🚧 Sedang dikerjakan | ⬜ Belum dimulai

| Modul / Komponen | Status | Catatan |
| :--- | :-: | :--- |
| Setup Express & koneksi Sequelize PostgreSQL | ✅ | `config/database.js`, `DB_SYNC=false`. |
| 4 model & relasi | ✅ | `User.js`, `NewsCategory.js`, `FactCheckRequest.js`, `AiVerificationResult.js` di `models/`. |
| Autentikasi JWT & RBAC | ✅ | `authMiddleware.js`, `authController.js`, `authRoutes.js`. |
| CRUDS Klaim, Search `?q=` & Validasi | ✅ | `claimController.js`, `validateMiddleware.js`, validasi `confidenceScore`. |
| Upload Screenshot (`Multer`) | ✅ | `uploadMiddleware.js` + folder `uploads/` (lokal); perlu *object storage* untuk persistensi di Vercel. |
| Dokumentasi OpenAPI / Swagger UI | ✅ | `swagger.js` (`/api-docs`). |
| Deployment Vercel & Supabase | 🚧 | Konfigurasi SSL/pooler & `vercel.json`. |

---

## 3. Progress Mingguan

> Lengkapi hash commit/tanggal persisnya dengan `git log --date=short --format="%ad %h %s"` sebelum pengumpulan.

### Minggu 1 (Tahap Awal — Setup & Skema)
- Inisialisasi repositori `0097_CekFakta_API`, `package.json`, `.env.example`, `.gitignore`, dan koneksi PostgreSQL di `config/database.js`.
- Penyusunan model Sequelize (`User.js`, `NewsCategory.js`, `FactCheckRequest.js`, `AiVerificationResult.js`, `models/index.js`) dan seeder `seeders/seedCategories.js`.

### Minggu 2 (Auth, RBAC & Endpoint Inti)
- Implementasi autentikasi JWT serta middleware `authMiddleware.js` dan `validateMiddleware.js`.
- Pembuatan `routes/` dan `controllers/` (`authController.js`, `categoryController.js`, `claimController.js`) serta dokumentasi `swagger.js`.

### Minggu 3 (21 – 27 Desember 2026 — Pengujian, Upload & Persiapan Cloud)
- **Pengujian Lokal & Validasi:** Uji RBAC `ADMIN`, pencarian/filter `?q=`, validasi `confidenceScore` (`400`), dan upload `multipart/form-data` via `uploadMiddleware.js` (`201`, tersimpan ke `uploads/`).
- **Dokumentasi & Deployment:** Penyusunan ERD & Use Case di Google Docs, penyesuaian `README.md`, dan persiapan migrasi ke Supabase PostgreSQL + Vercel (`DB_SYNC=false`, SSL/pooler, evaluasi *ephemeral storage*).

---

## 4. Cara Menjalankan

### Prasyarat
- **Node.js** dan **npm** terpasang.
- **PostgreSQL** (lokal via Homebrew/Postgres.app untuk pengembangan, atau proyek **Supabase** aktif untuk produksi).
- File konfigurasi proyek (`config/database.js`, `server.js`, `seeders/seedCategories.js`, `.env.example`).

### Instalasi & Konfigurasi
1. **Pasang dependensi proyek:**
   ```bash
   npm install
   ```

2. **Buat file `.env` dari template (jangan di-commit ke Git):**
   ```bash
   cp .env.example .env
   ```

3. **Isi variabel di `.env`** sesuai koneksi database yang dipakai (lokal atau Supabase), secret JWT, dan `DB_SYNC=false` agar skema tabel tidak diubah otomatis saat runtime.

### Menjalankan Database (Perintah Satu per Satu)

#### Opsi A — PostgreSQL Lokal (macOS / Homebrew)
1. **Jalankan service PostgreSQL:**
   ```bash
   brew services start postgresql@16
   ```

2. **Pastikan service sudah berstatus `started`:**
   ```bash
   brew services list
   ```

3. **Masuk ke CLI PostgreSQL:**
   ```bash
   psql -h localhost -U postgres
   ```

4. **Buat database proyek (jika belum ada):**
   ```sql
   CREATE DATABASE cekfakta_pws;
   ```

5. **Keluar dari `psql`:**
   ```sql
   \q
   ```

6. **Verifikasi koneksi & daftar tabel (opsional):**
   ```bash
   psql -h localhost -U postgres -d cekfakta_pws -c "\dt"
   ```

#### Opsi B — Supabase (Cloud PostgreSQL)
1. **Pastikan proyek di dashboard Supabase berstatus `Active`** (tidak sedang *paused*; Supabase tidak memerlukan perintah `start` lokal).
2. **Salin connection string PostgreSQL** (mode *pooler* / SSL sesuai konfigurasi `config/database.js`).
3. **Tes koneksi dari terminal:**
   ```bash
   psql "<DATABASE_URL_SUPABASE>" -c "SELECT 1;"
   ```
4. **Cek daftar tabel yang sudah ada (opsional):**
   ```bash
   psql "<DATABASE_URL_SUPABASE>" -c "\dt"
   ```

#### Seeding Data Awal (Jalankan Sekali Saja)
```bash
node seeders/seedCategories.js
```

### Menjalankan Server Backend
1. **Jalankan server dengan auto-reload (`nodemon`):**
   ```bash
   npx nodemon server.js
   ```
   *(Alternatif tanpa `nodemon`: `node server.js`.)*

2. **Verifikasi lokal:**
   - Health check: `GET http://localhost:3000/health`
   - Swagger UI: `http://localhost:3000/api-docs`
   - File upload statis: `http://localhost:3000/uploads/<nama-file>`

### Deployment (Vercel & Supabase)
1. Buat database PostgreSQL di Supabase dan ambil *connection string* (SSL / *pooler*).
2. Import repositori ke Vercel dan isi *Environment Variables* (`DATABASE_URL` atau variabel DB, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `DB_SYNC=false`).
3. Pastikan `vercel.json` mengarahkan *routing* ke `server.js`, lalu *deploy*.
4. Jalankan *seed* kategori sekali ke database target bila belum terisi, lalu uji `/health`, `/api-docs`, dan `/api/categories`.
5. **Catatan Serverless:** Direktori `uploads/` di Vercel bersifat *ephemeral*, sehingga unggahan file tidak persisten antar-*invocation* tanpa *object storage* eksternal.

---

## 5. Struktur File
```text
0097_CekFakta_API/
├── config/
│   └── database.js
├── controllers/
│   ├── authController.js
│   ├── categoryController.js
│   └── claimController.js
├── middlewares/
│   ├── authMiddleware.js
│   ├── uploadMiddleware.js
│   └── validateMiddleware.js
├── models/
│   ├── AiVerificationResult.js
│   ├── FactCheckRequest.js
│   ├── index.js
│   ├── NewsCategory.js
│   └── User.js
├── routes/
│   ├── authRoutes.js
│   ├── categoryRoutes.js
│   └── claimRoutes.js
├── seeders/
│   └── seedCategories.js
├── uploads/
├── .env
├── .env.example
├── .gitignore
├── package-lock.json
├── package.json
├── README.md
├── server.js
└── swagger.js
```
