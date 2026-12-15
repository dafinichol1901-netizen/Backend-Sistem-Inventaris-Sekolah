# Manual Book Teknis

## Backend Sistem Inventaris Sekolah API

| Informasi | Nilai |
| --- | --- |
| Penyusun | Dafi Nanggala |
| Teknologi utama | Node.js, Express, MongoDB, Mongoose |
| Versi spesifikasi API | 1.0.0 |
| Versi dokumen | 1.0 |
| Tanggal | 15 Desember 2026 |

---

## Daftar Isi

1. [Deskripsi Proyek](#1-deskripsi-proyek)
2. [Spesifikasi Teknis](#2-spesifikasi-teknis)
3. [Arsitektur dan Struktur Folder](#3-arsitektur-dan-struktur-folder)
4. [Database dan Relasi Data](#4-database-dan-relasi-data)
5. [Instalasi dan Konfigurasi](#5-instalasi-dan-konfigurasi)
6. [Menjalankan Aplikasi](#6-menjalankan-aplikasi)
7. [Autentikasi dan Hak Akses](#7-autentikasi-dan-hak-akses)
8. [Alur Bisnis Peminjaman dan Pengembalian](#8-alur-bisnis-peminjaman-dan-pengembalian)
9. [Dokumentasi Endpoint](#9-dokumentasi-endpoint)
10. [Parameter Pencarian dan Pagination](#10-parameter-pencarian-dan-pagination)
11. [Validasi dan Penanganan Error](#11-validasi-dan-penanganan-error)
12. [Pengujian dan Bukti Pengujian](#12-pengujian-dan-bukti-pengujian)
13. [Keamanan dan Batasan Implementasi](#13-keamanan-dan-batasan-implementasi)
14. [Pemecahan Masalah](#14-pemecahan-masalah)
15. [Lampiran](#15-lampiran)

## 1. Deskripsi Proyek

Backend Sistem Inventaris Sekolah API adalah layanan REST untuk mencatat barang inventaris sekolah, kategori barang, peminjaman, pengembalian, serta aktivitas pengguna dan admin. API menyimpan data dalam MongoDB dan mengelola schema serta relasi dokumen dengan Mongoose.

Sistem memisahkan route, controller, service, model, middleware, dan validator agar alur request dan aturan bisnis dapat dibaca serta dikembangkan secara terstruktur. User dapat melihat barang, mengajukan peminjaman, dan mengajukan pengembalian. Admin dapat mengelola kategori dan barang, memproses peminjaman/pengembalian, serta melihat seluruh data yang disediakan untuk admin. Sistem eksternal dapat mengirim catatan aktivitas dengan API Key.

### Tujuan dan cakupan

- Menyediakan endpoint REST dengan format URL dan HTTP method yang konsisten.
- Menjaga hak akses endpoint menggunakan JWT dan role `user`/`admin`.
- Memastikan stok barang diperiksa di server dan diperbarui dalam transaksi bisnis.
- Menyimpan jejak audit pada dokumen dan mencatat aktivitas penting.
- Mendokumentasikan request dan response melalui Swagger UI serta Postman.

## 2. Spesifikasi Teknis

| Komponen | Spesifikasi |
| --- | --- |
| Runtime | Node.js 22 atau lebih baru |
| Framework HTTP | Express 5 |
| Database | MongoDB Atlas atau deployment MongoDB yang dapat diakses aplikasi |
| ODM | Mongoose |
| Password hashing | bcryptjs |
| Token autentikasi | JSON Web Token melalui `jsonwebtoken` |
| Validasi request | express-validator |
| Request logging | Morgan |
| Dokumentasi API | OpenAPI 3.0.3 dan Swagger UI Express |
| Automated test | Jest dan Supertest |
| Konfigurasi | dotenv |
| Format API | JSON melalui HTTP |

Operasi persetujuan peminjaman dan verifikasi pengembalian menggunakan transaksi MongoDB. Database yang dipakai harus mendukung transaksi, seperti Atlas replica set atau deployment replica set/sharded cluster.

## 3. Arsitektur dan Struktur Folder

### Pola pemrosesan request

```mermaid
flowchart LR
  C[Client: Postman / aplikasi lain] --> R[Express route]
  R --> M[Middleware: auth, role, API key]
  M --> V[Validator]
  V --> CT[Controller]
  CT --> S[Service / aturan bisnis]
  S --> MD[Mongoose model]
  MD --> DB[(MongoDB)]
  CT --> ER[Error handler global]
  S --> AL[Activity log]
```

Route menentukan akses dan validator yang digunakan. Controller meneruskan data request ke service serta membentuk response HTTP. Service menjalankan aturan bisnis dan operasi database melalui model Mongoose. Error operasional diteruskan ke handler global.

### Struktur proyek

```text
Backend Sistem Inventaris Sekolah/
├── docs/
│   └── MANUAL_BOOK.md
├── postman/
│   ├── Sistem-Inventaris-Sekolah.postman_collection.json
│   ├── Local-Development.postman_environment.example.json
│   └── README.md
├── src/
│   ├── config/       # Koneksi MongoDB dan spesifikasi OpenAPI
│   ├── controllers/ # Request/response HTTP
│   ├── middleware/  # Auth, role, API key, logger, error handling
│   ├── models/      # Schema MongoDB
│   ├── routes/      # Pemetaan endpoint
│   ├── services/    # Aturan bisnis dan query data
│   ├── utils/       # AppError, catchAsync, pencatat aktivitas
│   ├── validators/  # Validasi body, parameter, dan query
│   ├── app.js       # Pemasangan middleware dan route
│   └── server.js    # Koneksi database dan HTTP listener
├── tests/
│   ├── api.test.js
│   └── unit/
├── .env.example
├── jest.config.js
├── package.json
└── README.md
```

## 4. Database dan Relasi Data

MongoDB menyimpan sekurang-kurangnya enam collection berikut. Nama collection fisik menggunakan bentuk plural yang tercantum pada tabel.

| Collection | Dokumen utama | Relasi dan kegunaan |
| --- | --- | --- |
| `users` | `name`, `email`, hash `password`, `role` | Pemilik akun dan pelaku transaksi. |
| `categories` | `name`, `description` | Kategori yang dirujuk oleh item. |
| `items` | `name`, `description`, `stock`, `condition`, `imageUrl`, `category` | Barang inventaris; `category` mereferensikan `categories`. |
| `loans` | `user`, `item`, `quantity`, `itemSnapshot`, `status`, tanggal pinjam/jatuh tempo | Transaksi peminjaman; mereferensikan user dan item. Snapshot menyimpan nama item/kategori ketika pengajuan dibuat. |
| `returns` | `loan`, `status`, `notes`, `verifiedBy`, `verifiedAt` | Pengajuan pengembalian yang mereferensikan loan. |
| `activity_logs` | `user`, `activityType`, `description`, `source`, `metadata` | Jejak aksi user, admin, sistem, atau callback eksternal. |

Relasi utama:

```mermaid
erDiagram
  USER ||--o{ LOAN : mengajukan
  USER ||--o{ ACTIVITY_LOG : melakukan
  CATEGORY ||--o{ ITEM : mengelompokkan
  ITEM ||--o{ LOAN : dipinjam
  LOAN ||--o{ RETURN : memiliki
```

Dokumen menggunakan audit field `created_by`, `updated_by`, `created_at`, `updated_at`, dan `archived`. Penghapusan kategori dan barang dilakukan dengan soft delete/arsip sehingga data tidak langsung dihapus secara fisik. Password user tidak disertakan pada response JSON.

## 5. Instalasi dan Konfigurasi

### Persyaratan

- Node.js 22+ dan npm.
- MongoDB Atlas atau MongoDB yang mendukung transaksi.
- Akses internet jika memakai MongoDB Atlas.
- Postman untuk pengujian manual.

### Instalasi package

Buka terminal pada folder backend, lalu jalankan:

```powershell
npm.cmd install
Copy-Item .env.example .env
```

Jika berjalan pada macOS/Linux, padanan perintahnya adalah `npm install` dan `cp .env.example .env`.

Isi `.env` lokal. Untuk Atlas, masukkan connection string cluster pada `MONGODB_URI`; pastikan IP komputer diizinkan pada Network Access dan user database memiliki hak akses yang diperlukan. Nilai asli `.env` tidak boleh dibagikan atau dimasukkan ke repository.

Buat secret acak untuk JWT dan API Key. Jalankan perintah ini dua kali dan gunakan hasil yang berbeda:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

### Environment variables

| Variabel | Wajib | Fungsi/default |
| --- | --- | --- |
| `NODE_ENV` | Tidak | Mode pada template adalah `development`. |
| `PORT` | Tidak | Port server; default `3000`. |
| `MONGODB_URI` | Ya | Connection string MongoDB. |
| `JWT_SECRET` | Ya | Secret JWT, minimal 32 karakter dan bukan nilai placeholder. |
| `JWT_EXPIRES_IN` | Tidak | Masa berlaku token; default `1h`, misalnya `30m` atau `1d`. |
| `BCRYPT_SALT_ROUNDS` | Tidak | Jumlah rounds bcrypt; default `12`. Nilai di luar rentang 10–15 menggunakan nilai fallback 12. |
| `EXTERNAL_API_KEY` | Untuk callback | Secret endpoint callback pada header `x-api-key`. Harus dikonfigurasi untuk memakai endpoint tersebut. |

## 6. Menjalankan Aplikasi

Jalankan mode development:

```powershell
npm.cmd run dev
```

Atau mode server biasa:

```powershell
npm.cmd start
```

Server menghubungkan MongoDB sebelum membuka port HTTP. Default base URL adalah `http://localhost:3000`; port dapat diubah melalui `PORT`.

| Alamat | Fungsi |
| --- | --- |
| `http://localhost:3000/api-docs` | Swagger UI interaktif. |
| `http://localhost:3000/api-docs.json` | Spesifikasi OpenAPI JSON. |

Tidak ada endpoint health check khusus pada implementasi saat ini. Koneksi database dan pesan server dapat diperiksa dari output terminal, atau kirim request ke endpoint API yang sesuai setelah konfigurasi berhasil.

## 7. Autentikasi dan Hak Akses

### Registrasi dan login

Registrasi tersedia di `POST /api/auth/register`. Field yang diperlukan adalah nama 2–100 karakter, email valid, dan password 8–72 karakter. Akun publik selalu dibuat dengan role `user`; pemberian role `admin` dilakukan oleh pengelola secara aman di database.

Login tersedia di `POST /api/auth/login`. Response sukses menghasilkan `accessToken`. Untuk route JWT, sertakan:

```http
Authorization: Bearer <accessToken>
```

Token memiliki masa berlaku sesuai `JWT_EXPIRES_IN`. Jika menerima error `TOKEN_EXPIRED`, login kembali dan gunakan token terbaru.

### Matriks akses

| Area | Publik | User | Admin | API Key |
| --- | --- | --- | --- | --- |
| Registrasi/login | Ya | Ya | Ya | Tidak |
| Membaca item | Ya | Ya | Ya | Tidak |
| Mengelola item | Tidak | Tidak | Ya | Tidak |
| Semua endpoint kategori | Tidak | Tidak | Ya | Tidak |
| Mengajukan dan melihat loan sendiri | Tidak | Ya | Tidak | Tidak |
| Mengelola seluruh loan dan status | Tidak | Tidak | Ya | Tidak |
| Mengajukan dan melihat return sendiri | Tidak | Ya | Tidak | Tidak |
| Melihat/verifikasi seluruh return | Tidak | Tidak | Ya | Tidak |
| Activity log milik sendiri | Tidak | Ya | Tidak | Tidak |
| Seluruh activity log | Tidak | Tidak | Ya | Tidak |
| Callback aktivitas eksternal | Tidak | Tidak | Tidak | Ya |

Admin tidak otomatis menggunakan endpoint riwayat khusus role user; tabel mengikuti middleware akses route yang aktif.

## 8. Alur Bisnis Peminjaman dan Pengembalian

### Peminjaman

1. User mengirim `POST /api/loans` dengan `itemId` dan `quantity`.
2. Service memastikan item dan kategori aktif serta stok saat ini cukup untuk jumlah yang diminta.
3. Sistem menyimpan loan dengan status `pending` dan snapshot ID/nama item serta kategori. Stok belum dikurangi pada tahap pengajuan.
4. Admin mengubah status ke `approved`. Dalam transaksi, sistem memeriksa stok sekali lagi dan menguranginya. Jika stok sudah tidak cukup, perubahan gagal dengan `INSUFFICIENT_STOCK`.
5. Admin dapat menandai loan `borrowed`; `borrowedAt` dicatat dan `dueDate` default menjadi tujuh hari setelah penyerahan. Admin boleh memberikan tanggal jatuh tempo lain yang valid.
6. Admin dapat menolak loan `pending` tanpa perubahan stok. Jika loan yang sudah `approved` ditolak sebelum diserahkan, stok yang telah dicadangkan dikembalikan.

### Pengembalian

1. User hanya dapat mengajukan pengembalian untuk loan berstatus `borrowed` atau `overdue`.
2. Pengajuan return memiliki status awal `pending`; user dapat menyertakan `notes` opsional.
3. Admin memverifikasi dengan status `verified` (default) atau menolak dengan `rejected`.
4. Jika diverifikasi, dalam transaksi stok bertambah kembali, return ditandai `verified`, dan loan menjadi `returned`.
5. Jika pengajuan return ditolak, stok tidak bertambah dan loan tetap dalam kondisi berjalan.

Status loan yang dikenal schema: `pending`, `approved`, `borrowed`, `returned`, `rejected`, dan `overdue`. Status `overdue` tersedia sebagai nilai data/filter, tetapi tidak ada scheduler otomatis yang mengubah loan melewati due date pada implementasi saat ini.

## 9. Dokumentasi Endpoint

Dokumentasi request/response lengkap, skema, dan percobaan endpoint tersedia pada [Swagger UI](http://localhost:3000/api-docs) setelah server lokal berjalan. Tabel berikut merangkum seluruh route aplikasi.

### Auth

| Method | Endpoint | Akses | Body/hasil utama |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Publik | `name`, `email`, `password`; membuat user role `user`. Sukses `201`. |
| `POST` | `/api/auth/login` | Publik | `email`, `password`; mengembalikan user dan JWT. Sukses `200`. |

### Categories

Semua route kategori memerlukan Bearer JWT role `admin`.

| Method | Endpoint | Kegunaan | Sukses |
| --- | --- | --- | --- |
| `GET` | `/api/categories` | Daftar kategori; mendukung pencarian, sorting, pagination. | `200` |
| `GET` | `/api/categories/:id` | Detail kategori. | `200` |
| `POST` | `/api/categories` | Membuat kategori (`name`, `description`). | `201` |
| `PUT` | `/api/categories/:id` | Memperbarui nama dan deskripsi. | `200` |
| `DELETE` | `/api/categories/:id` | Mengarsipkan kategori. Kategori yang masih digunakan item aktif dapat ditolak. | `200` |

### Items

`GET` daftar dan detail item dapat diakses publik. Operasi create/update/archive hanya admin.

| Method | Endpoint | Body/parameter utama | Sukses |
| --- | --- | --- | --- |
| `GET` | `/api/items` | Query pencarian, filter, sorting, pagination. | `200` |
| `GET` | `/api/items/:id` | ID item. | `200` |
| `POST` | `/api/items` | Admin: `name`, `description`, `stock`, `category`; `condition` dan `imageUrl` opsional. | `201` |
| `PUT` | `/api/items/:id` | Admin: field item yang tervalidasi. | `200` |
| `DELETE` | `/api/items/:id` | Admin: mengarsipkan item. | `200` |

Nilai `condition`: `good`, `minor_damage`, atau `major_damage`. `stock` harus bilangan bulat minimal nol. `category` harus berupa ID kategori MongoDB yang valid dan aktif.

### Loans

| Method | Endpoint | Akses | Body/parameter utama | Sukses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/loans` | User | `itemId`, `quantity` | `201` |
| `GET` | `/api/loans/my` | User | Query `status`, `page`, `limit` | `200` |
| `GET` | `/api/loans/my/:id` | User | Detail loan milik user aktif | `200` |
| `GET` | `/api/loans` | Admin | Query `status`, `page`, `limit` | `200` |
| `GET` | `/api/loans/:id` | Admin | Detail loan | `200` |
| `PATCH` | `/api/loans/:id/status` | Admin | `status`; `dueDate` opsional saat status `borrowed` | `200` |

Transisi status admin yang diterima: `pending` ke `approved` atau `rejected`; `approved` ke `borrowed` atau `rejected`. Transisi yang tidak diizinkan menghasilkan `409 LOAN_STATE_CONFLICT`.

### Returns

| Method | Endpoint | Akses | Body/parameter utama | Sukses |
| --- | --- | --- | --- | --- |
| `POST` | `/api/returns` | User | `loanId`; `notes` opsional | `201` |
| `GET` | `/api/returns/my` | User | Query `page`, `limit` | `200` |
| `GET` | `/api/returns` | Admin | Query `page`, `limit` | `200` |
| `PATCH` | `/api/returns/:id/verify` | Admin | `status`: `verified` atau `rejected`; default `verified` | `200` |

### Activity Logs dan External Callback

| Method | Endpoint | Akses | Query/body | Sukses |
| --- | --- | --- | --- | --- |
| `GET` | `/api/activity-logs/my` | User | Filter `activityType`, `startDate`, `endDate`, `page`, `limit` | `200` |
| `GET` | `/api/activity-logs` | Admin | Filter `activityType`, `startDate`, `endDate`, `page`, `limit` | `200` |
| `POST` | `/api/external/activity` | API Key | Header `x-api-key`; body `userId`, `activityType`, `description` | `201` |

Activity log mencatat aksi penting seperti registrasi, login, perubahan item, proses loan/return, serta callback eksternal. Callback menggunakan `EXTERNAL_API_KEY` pada header dan tidak menggunakan JWT user.

## 10. Parameter Pencarian dan Pagination

| Resource | Parameter | Keterangan |
| --- | --- | --- |
| Items | `search` | Mencari nama atau deskripsi item. Maksimal 100 karakter. |
| Items | `category` | Filter berdasarkan ID kategori MongoDB. |
| Items | `condition` | Salah satu: `good`, `minor_damage`, `major_damage`. |
| Items | `sort` | Salah satu: `name`, `-name`, `stock`, `-stock`, `createdAt`, `-createdAt`. Tanda minus berarti urutan terbalik. |
| Categories | `search`, `sort` | Pencarian nama; sorting `name`, `-name`, `createdAt`, `-createdAt`. |
| Loans | `status` | Filter status loan yang dikenal schema. |
| Activity Logs | `activityType` | Filter berdasarkan jenis aktivitas. |
| Activity Logs | `startDate`, `endDate` | Rentang waktu ISO 8601; `endDate` tidak boleh lebih awal dari `startDate`. |
| Semua daftar berhalaman | `page`, `limit` | Default `page=1`, `limit=10`; `limit` maksimum 100. |

Contoh pencarian item:

```http
GET /api/items?search=proyektor&condition=good&sort=-stock&page=1&limit=10
```

Response daftar memuat jumlah hasil, data, dan metadata pagination seperti `page`, `limit`, `total`, dan `totalPages`.

## 11. Validasi dan Penanganan Error

Request body, parameter ID, dan query diperiksa menggunakan express-validator sebelum service dijalankan. Contoh format error:

```json
{
  "status": "error",
  "code": "VALIDATION_ERROR",
  "message": "Validasi input gagal.",
  "errors": [
    {
      "field": "quantity",
      "message": "Jumlah pinjaman minimal 1."
    }
  ]
}
```

| HTTP status | Penggunaan umum |
| --- | --- |
| `200` | Pembacaan atau perubahan berhasil. |
| `201` | Resource baru berhasil dibuat. |
| `400` | Input, JSON, ID, atau query tidak valid. |
| `401` | Token atau API Key tidak ada/tidak valid, atau token kedaluwarsa. |
| `403` | Role tidak memiliki akses atau API Key tidak cocok. |
| `404` | Resource tidak ditemukan atau tidak aktif. |
| `409` | Konflik bisnis, seperti nama kategori duplikat, stok tidak cukup, atau transisi status tidak valid. |
| `500` | Kesalahan server atau konfigurasi secret/API Key. |

`AppError` membawa status dan kode error operasional. `catchAsync` meneruskan error async ke error handler global agar format response konsisten.

## 12. Pengujian dan Bukti Pengujian

### Pengujian otomatis

Jalankan seluruh suite melalui PowerShell:

```powershell
npm.cmd test
```

Hasil run terakhir yang tercatat untuk proyek ini:

```text
Test Suites: 3 passed, 3 total
Tests:       16 passed, 16 total
```

Suite mencakup validasi dan akses route API, login, pencarian/pagination item, skenario loan, return/activity log, callback API Key, filter log, serta unit test service loan. Test API menggunakan mock service/model pada bagian yang relevan; hasil ini bukan klaim bahwa test otomatis menjalankan seluruh alur database live. Pengujian manual Postman pada server yang terhubung ke MongoDB melengkapi bukti alur endpoint.

### Pengujian manual

Collection Postman proyek tersedia di [`../postman/Sistem-Inventaris-Sekolah.postman_collection.json`](../postman/Sistem-Inventaris-Sekolah.postman_collection.json). Bukti Postman, Swagger, terminal, dan kode telah dikumpulkan terpisah di Google Drive pada folder `Production Stage 2`.

| Skenario/bukti | File screenshot |
| --- | --- |
| Hasil Jest dan Supertest | `PS2_08a-jest-supertest-results-16-passed.png` |
| Login admin di Postman | `PS2_09c-postman-auth-login-admin-200.png` |
| Swagger UI | `PS2_10a-swagger-ui-overview.png` |
| Daftar item melalui Swagger | `PS2_10b-swagger-items-list-200.png` |
| Route admin melalui Swagger | `PS2_10c-swagger-admin-authorized-200.png` |
| Pengajuan loan pending dan snapshot kode | `PS2_12a-code-loan-stock-pending-snapshot.png`; `PS2_12b-postman-loan-pending-snapshot-201.png` |
| Keputusan admin loan | `PS2_13a-code-loan-admin-approval-rejection.png`; `PS2_13b-postman-loan-approved-200.png`; `PS2_13e-postman-admin-reject-loan-200.png` |
| Stok setelah penolakan | `PS2_13d-postman-item-stock-before-reject-200.png`; `PS2_13f-postman-item-stock-after-reject-200.png` |

Screenshot lengkap alur loan/return dan endpoint lain disimpan bersama bukti tersebut di Drive. Jangan menambahkan screenshot yang menampilkan password, token aktif, MongoDB URI, atau nilai API Key.

## 13. Keamanan dan Batasan Implementasi

- `.env` dan `node_modules` dikecualikan oleh `.gitignore`; hanya `.env.example` tanpa kredensial yang disimpan pada repository.
- Password di-hash dengan bcrypt sebelum disimpan dan field password tidak dikirim pada response publik.
- JWT ditandatangani dengan `JWT_SECRET` dan middleware memeriksa token serta status akun.
- Admin dibuat dengan mengatur role akun secara aman oleh pengelola. Registrasi publik tidak dapat menetapkan role admin.
- Callback machine-to-machine menggunakan API Key yang dibandingkan dengan cara timing-safe.
- Pengurangan dan pengembalian stok pada proses transaksi memakai MongoDB transaction.
- Penghapusan kategori/item adalah soft delete menggunakan field `archived`.
- Tidak ada scheduler otomatis untuk mengubah loan menjadi `overdue` ketika melewati `dueDate`.
- Endpoint profil seperti `GET /api/auth/me` belum tersedia pada versi aplikasi ini.

## 14. Pemecahan Masalah

| Gejala | Langkah pemeriksaan |
| --- | --- |
| Server gagal saat koneksi database | Pastikan `.env` berada di folder backend, `MONGODB_URI` benar, user Atlas valid, dan IP sudah diizinkan. |
| Error autentikasi Atlas | Periksa username/password database, karakter khusus yang perlu di-URL-encode, dan nama database pada URI. Jangan membagikan URI berisi password. |
| Transaksi loan/return gagal di MongoDB lokal | Pastikan server MongoDB dijalankan sebagai replica set; MongoDB standalone tidak mendukung multi-document transaction. |
| `JWT_SECRET` belum dikonfigurasi | Isi secret acak minimal 32 karakter pada `.env`, lalu restart server. |
| `TOKEN_EXPIRED` | Login kembali menggunakan akun yang sesuai dan perbarui Bearer Token di Postman. |
| `403 FORBIDDEN` untuk kategori/operasi admin | Login menggunakan akun role `admin`; registrasi biasa menghasilkan role `user`. |
| `INSUFFICIENT_STOCK` | Cek stok item saat ini; stok diverifikasi lagi pada saat admin menyetujui loan. |
| Callback mengembalikan error API Key | Pastikan `EXTERNAL_API_KEY` di server dan header `x-api-key` pada request sama, lalu restart server jika `.env` baru diubah. |
| Swagger tidak bisa dibuka | Pastikan server berhasil start dan gunakan port yang sesuai dengan nilai `PORT`. |

## 15. Lampiran

### Lampiran A — Contoh request

#### Registrasi user

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "name": "Pengguna Uji",
  "email": "user@example.com",
  "password": "PasswordUji123!"
}
```

#### Membuat kategori

```json
{
  "name": "Elektronik",
  "description": "Perangkat elektronik sekolah"
}
```

#### Membuat item

```json
{
  "name": "Proyektor",
  "description": "Proyektor untuk kegiatan belajar",
  "stock": 5,
  "condition": "good",
  "imageUrl": "https://example.com/proyektor.jpg",
  "category": "<CATEGORY_ID>"
}
```

#### Mengajukan loan

```json
{
  "itemId": "<ITEM_ID>",
  "quantity": 1
}
```

#### Menyetujui loan atau menandai barang diserahkan

```json
{
  "status": "approved"
}
```

```json
{
  "status": "borrowed",
  "dueDate": "2026-12-22T00:00:00.000Z"
}
```

#### Mengajukan dan memverifikasi pengembalian

```json
{
  "loanId": "<LOAN_ID>",
  "notes": "Barang dikembalikan dalam kondisi baik."
}
```

```json
{
  "status": "verified"
}
```

#### Callback aktivitas eksternal

Header request harus memuat `x-api-key`; jangan mengganti placeholder di bawah dengan key asli dalam dokumen yang dibagikan.

```json
{
  "userId": "<USER_ID>",
  "activityType": "external_notification",
  "description": "Pengingat pengembalian barang dikirim."
}
```

### Lampiran B — Referensi repository

- [README proyek](../README.md)
- [Swagger/OpenAPI source](../src/config/openapiSpec.js)
- [Postman collection](../postman/Sistem-Inventaris-Sekolah.postman_collection.json)
- [Contoh environment Postman](../postman/Local-Development.postman_environment.example.json)
- [Jest API tests](../tests/api.test.js)
- [Jest unit tests untuk loan](../tests/unit/loanService.test.js)

### Lampiran C — Checklist sebelum dibagikan

- Pastikan tabel hasil test sesuai hasil run terbaru.
- Pastikan screenshot pada folder Drive dapat dibuka dan nama filenya sesuai daftar bukti.
- Jangan melampirkan `.env`, environment Postman lokal berisi kredensial/token, atau screenshot yang menampilkan secret.
- Perbarui versi dan tanggal dokumen jika endpoint atau konfigurasi berubah.
