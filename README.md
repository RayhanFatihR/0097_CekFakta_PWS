# 0097_CekFakta_PWS

# CekFakta API (Backend REST API)

Backend REST API untuk **CekFakta**, aplikasi pengajuan dan verifikasi klaim berita/informasi. Mendukung autentikasi **JWT**, kontrol akses berbasis peran (**RBAC** `USER` & `ADMIN`), pengelolaan kategori berita, pengajuan klaim beserta unggahan bukti (`multipart/form-data`), pencarian/filter (`?q=`), validasi hasil verifikasi (`confidenceScore`), dan dokumentasi **Swagger UI / OpenAPI**. Dibuat dengan **Node.js**, **Express**, **Sequelize**, dan **PostgreSQL** (Supabase) untuk mata kuliah **Pengembangan Web Service 2026**.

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
| Setup Express & koneksi Sequelize PostgreSQL | ✅ | `DB_SYNC=false` untuk menjaga skema produksi. |
| 4 model & relasi | ✅ | `users`, `news_categories`, `fact_check_requests`, `ai_verification_results`. |
| Autentikasi JWT & RBAC | ✅ | `USER` dan `ADMIN`. |
| CRUDS Klaim, Search `?q=` & Validasi | ✅ | Termasuk validasi `confidenceScore` (`400`). |
| Upload Screenshot (`Multer`) | ✅ | Teruji lokal (`201 Created`); perlu *object storage* untuk persistensi di Vercel. |
| Dokumentasi OpenAPI / Swagger UI | ✅ | Tersedia di `/api-docs`. |
| Deployment Vercel & Supabase | 🚧 | Konfigurasi SSL/pooler & `vercel.json`. |

---

## 3. Progress Mingguan

> Isi bagian ini dari `git log --stat` / daftar commit asli kamu agar riwayatnya akurat.

- **Setup & Skema:** Inisialisasi proyek, model Sequelize, dan relasi 4 tabel.
- **Auth, RBAC & Klaim:** Endpoint login/register, proteksi `ADMIN`, `?q=` search, validasi `400`, dan upload `multipart/form-data`.
- **Dokumentasi & Cloud:** Penyusunan ERD/Use Case di Google Docs, `README.md`, dan persiapan *deploy* Supabase + Vercel.

---

## 4. Cara Menjalankan

### Lokal

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
