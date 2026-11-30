<img width="1222" height="293" alt="image" src="https://github.com/user-attachments/assets/c07219a6-e23c-45d5-ab7e-4a832eaa9f98" /># LabTrack — Sistem Informasi Inventaris dan Peminjaman Alat Laboratorium

LabTrack adalah aplikasi web full-stack untuk membantu pengelolaan data inventaris perangkat Laboratorium Teknik Komputer dan proses peminjamannya. Melalui aplikasi ini, pengelola laboratorium (**Admin**) dapat mencatat kategori perangkat, mengelola data dan stok barang, serta memantau seluruh transaksi peminjaman. Pengguna (**Mahasiswa**) dapat melihat daftar alat yang tersedia dan mengajukan peminjaman sesuai hak aksesnya.

---

## Anggota Kelompok & Pembagian Tugas

| Nama | NIM | Job Desk | Endpoint / Halaman yang Dikerjakan |
| :--- | :--- | :--- | :--- |
| **Lula Khaisha Delavia** | `H1H024064` | CRUD Kategori Alat | `/api/kategori/*`, halaman pengelolaan kategori (`kategori.html`) |
| **Huriyatun Nur Anajmi** | `H1H024035` | CRUD Data Barang | `/api/barang/*`, halaman pengelolaan barang |
| **Arifin Budi Kusuma** | `H1H024040` | Autentikasi, Otorisasi, dan Backend Deployment | `/api/auth/register`, `/api/auth/login`, `/api/auth/profile`, middleware JWT & role, deployment backend |
| **Ahmadin Irfan Fauzi** | `H1H024060` | CRUD Peminjaman, Relasi/Pagination, dan Frontend Deployment | `/api/peminjaman/*`, halaman pengelolaan peminjaman, deployment frontend |

---
Ahmadin link video : https://youtu.be/cpYTIqerDJM?si=Vn0TFBdk3rgaZMJw

## Teknologi yang Digunakan

* **Backend:** Go, Fiber v3
* **ORM & Database:** GORM, MySQL / MariaDB
* **Validasi & Autentikasi:** `go-playground/validator/v10`, `golang-jwt/jwt/v5`, `golang.org/x/crypto/bcrypt`
* **Frontend:** HTML5, Tailwind CSS, Vanilla JavaScript (Fetch API)

---

## URL Deployment & Video Presentasi

* **Frontend (Produksi):** `[Isi URL Frontend Produksi]`
* **Backend API (Produksi):**(https://dd4.athafa.cloud (Cek status: https://dd4.athafa.cloud/api/status))
* **Video Presentasi (YouTube):** 1. Arifin: https://youtu.be/yaibBryPXBc?si=bu_WDpnMCtG48UTY

---

## Akun Demo (Uji Coba)

Gunakan akun berikut untuk menguji perbedaan hak akses (*role*) pada aplikasi:

| Role | Email | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@labtrack.com` | `Admin123!` | Mengelola kategori alat, mengelola data barang, melihat & mengelola seluruh transaksi peminjaman |
| **Mahasiswa** | `mahasiswa@labtrack.com` | `Mahasiswa123!` | Melihat data barang, mengajukan peminjaman alat, melihat & mengelola peminjaman miliknya |

---

## Cara Menjalankan di Lokal

### 1. Prasyarat
* Go (versi `1.23+`)
* MySQL / MariaDB (MAMP / DBngin / XAMPP)
* Git

### 2. Jalankan Backend
```bash
# Masuk ke direktori backend
cd backend

# Salin file konfigurasi environment
cp .env.example .env

# Sesuaikan konfigurasi database (DB_PORT, DB_USER, DB_PASS, DB_NAME) dan JWT_SECRET pada file .env
# Jalankan server backend
go run cmd/api/main.go

```

Server backend akan berjalan pada `http://localhost:8080`.

### 3. Jalankan Frontend

```bash
# Masuk ke direktori frontend
cd frontend

# Pastikan konstanta API_BASE_URL pada file JavaScript mengarah ke http://localhost:8080/api
# Buka index.html atau kategori.html menggunakan ekstensi Live Server di VS Code

```

---

## Dokumentasi API

Semua request ke endpoint yang terlindungi wajib menyertakan header autentikasi:

```http
Authorization: Bearer <token>

```

### 1. Status & Autentikasi

| Method | Endpoint | Keterangan | Auth | Role |
| --- | --- | --- | --- | --- |
| `GET` | `/api/status` | Cek status kesehatan server API | Tidak | Publik |
| `POST` | `/api/auth/register` | Registrasi akun baru (otomatis role `mahasiswa`) | Tidak | Publik |
| `POST` | `/api/auth/login` | Login pengguna dan mendapatkan token JWT | Tidak | Publik |
| `GET` | `/api/auth/profile` | Mengambil data profil pengguna yang sedang login | Ya | Semua |

### 2. Kategori Alat (`/api/kategori`)

| Method | Endpoint | Keterangan | Auth | Role |
| --- | --- | --- | --- | --- |
| `GET` | `/api/kategori` | Mengambil daftar semua kategori perangkat laboratorium | Ya | Admin, Mahasiswa |
| `GET` | `/api/kategori/:id` | Mengambil detail kategori berdasarkan ID | Ya | Admin, Mahasiswa |
| `POST` | `/api/kategori` | Menambahkan kategori perangkat baru | Ya | Admin |
| `PUT` | `/api/kategori/:id` | Memperbarui data kategori perangkat | Ya | Admin |
| `DELETE` | `/api/kategori/:id` | Menghapus kategori perangkat | Ya | Admin |

### 3. Data Barang (`/api/barang`)

| Method | Endpoint | Keterangan | Auth | Role |
| --- | --- | --- | --- | --- |
| `GET` | `/api/barang` | Mengambil daftar barang (pagination, pencarian & filter, relasi kategori) | Ya | Admin, Mahasiswa |
| `GET` | `/api/barang/:id` | Mengambil detail barang berdasarkan ID | Ya | Admin, Mahasiswa |
| `POST` | `/api/barang` | Menambahkan data barang baru | Ya | Admin |
| `PUT` | `/api/barang/:id` | Memperbarui data barang dan stok | Ya | Admin |
| `DELETE` | `/api/barang/:id` | Menghapus data barang | Ya | Admin |

### 4. Peminjaman (`/api/peminjaman`)

| Method | Endpoint | Keterangan | Auth | Role |
| --- | --- | --- | --- | --- |
| `GET` | `/api/peminjaman` | Mengambil daftar peminjaman (Admin: semua data; Mahasiswa: milik sendiri; GORM Preload `user` & `barang`) | Ya | Admin, Mahasiswa |
| `GET` | `/api/peminjaman/:id` | Mengambil detail transaksi peminjaman | Ya | Admin, Mahasiswa |
| `POST` | `/api/peminjaman` | Mengajukan peminjaman alat baru | Ya | Admin, Mahasiswa |
| `PUT` | `/api/peminjaman/:id` | Memperbarui data atau status peminjaman | Ya | Admin, Mahasiswa |
| `DELETE` | `/api/peminjaman/:id` | Menghapus / membatalkan data peminjaman | Ya | Admin, Mahasiswa |

