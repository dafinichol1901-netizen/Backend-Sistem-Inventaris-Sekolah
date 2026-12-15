# Sistem Inventaris Sekolah API

REST API untuk mengelola inventaris sekolah, mulai dari kategori dan data barang hingga peminjaman, pengembalian, dan pencatatan aktivitas. API dibuat menggunakan Node.js, Express, dan MongoDB dengan pemisahan route, controller, service, model, middleware, dan validator.

## Daftar Isi

- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Struktur Proyek](#struktur-proyek)
- [Persyaratan](#persyaratan)
- [Instalasi dan Konfigurasi](#instalasi-dan-konfigurasi)
- [Environment Variables](#environment-variables)
- [Menjalankan Aplikasi](#menjalankan-aplikasi)
- [Dokumentasi API](#dokumentasi-api)
- [Autentikasi dan Hak Akses](#autentikasi-dan-hak-akses)
- [Ringkasan Endpoint](#ringkasan-endpoint)
- [Pengujian](#pengujian)
- [Postman](#postman)
- [Manual Book Teknis](#manual-book-teknis)
- [Penanganan Error](#penanganan-error)

## Fitur

- Registrasi dan login pengguna dengan password yang di-hash menggunakan bcrypt serta autentikasi JWT.
- Otorisasi berbasis role `user` dan `admin`.
- Pengelolaan kategori oleh admin dan pengelolaan barang dengan akses baca publik serta perubahan oleh admin.
- Pencarian barang berdasarkan nama atau deskripsi, filter kategori dan kondisi, sorting, serta pagination.
- Pengajuan peminjaman oleh user dengan validasi ketersediaan stok dan snapshot nama barang serta kategori.
- Verifikasi peminjaman oleh admin dengan perubahan stok yang diproses secara transaksional.
- Pengajuan pengembalian oleh user dan verifikasi admin untuk menambah stok serta menutup peminjaman.
- Riwayat peminjaman dan pengembalian untuk user, serta daftar seluruh data untuk admin.
- Activity log otomatis dan filter berdasarkan tipe aktivitas atau rentang tanggal.
- Endpoint callback untuk aktivitas dari sistem eksternal yang dilindungi API key.
- Validasi input, middleware error handling global, pagination, dan respons error JSON yang konsisten.
- Dokumentasi interaktif Swagger UI serta pengujian otomatis dengan Jest dan Supertest.

## Teknologi

| Area | Teknologi |
| --- | --- |
| Runtime | Node.js 22 atau lebih baru |
| Framework API | Express 5 |
| Database dan ODM | MongoDB, Mongoose |
| Autentikasi | JSON Web Token (`jsonwebtoken`), `bcryptjs` |
| Validasi | `express-validator` |
| Logging request | Morgan |
| Dokumentasi API | Swagger UI Express, OpenAPI |
| Pengujian | Jest, Supertest |
| Konfigurasi | dotenv |

## Struktur Proyek

```text
.
├── src/
│   ├── config/       # Koneksi database dan spesifikasi OpenAPI
│   ├── controllers/ # Penanganan request dan response HTTP
│   ├── middleware/  # Autentikasi, role, API key, logging, dan error handler
│   ├── models/      # Schema dan model MongoDB
│   ├── routes/      # Route API
│   ├── services/    # Logika bisnis dan akses data
│   ├── utils/       # Custom error dan helper
│   ├── validators/  # Aturan validasi request
│   ├── app.js       # Konfigurasi aplikasi Express
│   └── server.js    # Entry point dan koneksi database
├── tests/           # Test API dan unit test
├── postman/         # Collection dan contoh environment Postman
├── .env.example     # Template variabel environment
├── jest.config.js
├── package.json
└── README.md
```

## Persyaratan

- Node.js versi 22 atau lebih baru dan npm.
- MongoDB Atlas atau MongoDB lain yang dapat diakses aplikasi.
- MongoDB deployment yang mendukung transaksi (replica set atau sharded cluster) untuk proses persetujuan peminjaman dan verifikasi pengembalian. MongoDB Atlas menyediakan dukungan transaksi.

## Instalasi dan Konfigurasi

Jalankan perintah dari folder `Backend Sistem Inventaris Sekolah`:

```powershell
npm.cmd install
Copy-Item .env.example .env
```

Buka `.env`, lalu isi `MONGODB_URI` dengan connection string MongoDB. Untuk MongoDB Atlas, pastikan alamat IP sudah diizinkan pada Network Access dan username/password database sudah benar.

Buat secret acak dengan perintah berikut. Jalankan perintah dua kali agar `JWT_SECRET` dan `EXTERNAL_API_KEY` menggunakan nilai yang berbeda:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

> Isi nilai yang dihasilkan ke `.env`. Jangan masukkan secret, password, token JWT, atau connection string berisi kredensial ke GitHub, Postman collection, maupun screenshot. File `.env` diabaikan oleh Git; `.env.example` hanya berisi placeholder.

## Environment Variables

| Variabel | Wajib | Keterangan |
| --- | --- | --- |
| `NODE_ENV` | Tidak | Mode aplikasi; contoh pada template adalah `development`. |
| `PORT` | Tidak | Port HTTP; default aplikasi `3000`. |
| `MONGODB_URI` | Ya | URI koneksi database MongoDB. |
| `JWT_SECRET` | Ya | Secret JWT minimal 32 karakter; nilai placeholder pada template harus diganti. |
| `JWT_EXPIRES_IN` | Tidak | Masa berlaku JWT; default `1h`. Dapat menggunakan format waktu `jsonwebtoken`, misalnya `30m` atau `1d`. |
| `BCRYPT_SALT_ROUNDS` | Tidak | Jumlah salt rounds bcrypt; default `12`. |
| `EXTERNAL_API_KEY` | Ya untuk callback | Kunci rahasia untuk endpoint callback; kirim melalui header `x-api-key`. |

## Menjalankan Aplikasi

Mode development dengan nodemon:

```powershell
npm.cmd run dev
```

Mode biasa:

```powershell
npm.cmd start
```

Server menunggu koneksi MongoDB berhasil sebelum mulai menerima request. Jika aplikasi berhasil berjalan, base URL lokal adalah `http://localhost:3000` (atau port yang ditentukan oleh `PORT`).

## Dokumentasi API

- Swagger UI: <http://localhost:3000/api-docs>
- OpenAPI JSON: <http://localhost:3000/api-docs.json>

Jalankan server terlebih dahulu untuk membuka dokumentasi. Swagger UI memuat detail parameter, body request, skema respons, dan metode autentikasi setiap endpoint.

## Autentikasi dan Hak Akses

Endpoint yang membutuhkan login menggunakan header:

```http
Authorization: Bearer <accessToken>
```

Endpoint callback eksternal menggunakan:

```http
x-api-key: <EXTERNAL_API_KEY>
```

Registrasi publik selalu membuat akun dengan role `user`. Role `admin` harus diberikan secara aman oleh pengelola sistem; endpoint registrasi tidak menerima role dari request. Hak akses endpoint diringkas pada tabel berikut.

## Ringkasan Endpoint

| Method | Endpoint | Akses | Keterangan |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Publik | Registrasi user baru. |
| `POST` | `/api/auth/login` | Publik | Login user/admin dan memperoleh JWT. |
| `GET` | `/api/categories`, `/api/categories/:id` | Admin | Daftar dan detail kategori. |
| `POST`, `PUT`, `DELETE` | `/api/categories`, `/api/categories/:id` | Admin | Membuat, memperbarui, dan mengarsipkan kategori. |
| `GET` | `/api/items`, `/api/items/:id` | Publik | Daftar dan detail barang. |
| `POST`, `PUT`, `DELETE` | `/api/items`, `/api/items/:id` | Admin | Membuat, memperbarui, dan mengarsipkan barang. |
| `POST` | `/api/loans` | User | Mengajukan peminjaman; status awal `pending`. |
| `GET` | `/api/loans/my`, `/api/loans/my/:id` | User | Riwayat dan detail peminjaman milik sendiri. |
| `GET` | `/api/loans`, `/api/loans/:id` | Admin | Daftar seluruh peminjaman dan detailnya. |
| `PATCH` | `/api/loans/:id/status` | Admin | Menyetujui/menolak pengajuan atau mencatat penyerahan barang. |
| `POST` | `/api/returns` | User | Mengajukan pengembalian untuk peminjaman yang sedang berjalan. |
| `GET` | `/api/returns/my` | User | Riwayat pengembalian milik sendiri. |
| `GET` | `/api/returns` | Admin | Daftar seluruh pengembalian. |
| `PATCH` | `/api/returns/:id/verify` | Admin | Memverifikasi atau menolak pengembalian. |
| `GET` | `/api/activity-logs/my` | User | Activity log milik sendiri. |
| `GET` | `/api/activity-logs` | Admin | Seluruh activity log. |
| `POST` | `/api/external/activity` | API key | Mencatat aktivitas dari sistem eksternal. |

Daftar barang mendukung query `search`, `category`, `condition`, `sort`, `page`, dan `limit`. Activity log mendukung `activityType`, `startDate`, `endDate`, `page`, dan `limit`. Daftar peminjaman mendukung filter `status` serta pagination. Batas maksimal `limit` adalah 100.

Siklus utama peminjaman adalah `pending` → `approved` → `borrowed` → `returned`. Admin dapat menolak pengajuan `pending`; stok tidak berkurang. Saat disetujui, stok berkurang. Setelah pengembalian diverifikasi admin, stok bertambah dan loan ditutup sebagai `returned`.

## Pengujian

Jalankan seluruh test Jest dan Supertest:

```powershell
npm.cmd test
```

Perintah tambahan yang tersedia:

```powershell
npm.cmd run test:watch
npm.cmd run test:coverage
```

Test mencakup validasi request API, akses endpoint, callback API key, filter activity log, dan proses loan termasuk kondisi stok tidak mencukupi.

## Postman

Collection dan template environment tersedia di folder [`postman/`](postman/):

- [Postman collection](postman/Sistem-Inventaris-Sekolah.postman_collection.json)
- [Contoh environment lokal](postman/Local-Development.postman_environment.example.json)
- [Panduan penggunaan Postman](postman/README.md)

Import collection dan contoh environment, lalu isi kredensial lokal pada environment Postman. Environment lokal yang berisi token atau kredensial tidak disimpan di repository.

## Manual Book Teknis

Panduan teknis lengkap, dokumentasi endpoint, alur bisnis, bukti pengujian, dan lampiran tersedia di [docs/MANUAL_BOOK.md](docs/MANUAL_BOOK.md).

## Penanganan Error

Error API menggunakan format JSON yang konsisten. Contoh:

```json
{
  "status": "error",
  "code": "VALIDATION_ERROR",
  "message": "Validasi input gagal."
}
```

Status HTTP mengikuti kondisi request, misalnya `400` untuk validasi gagal, `401` untuk autentikasi yang tidak valid, `403` untuk role atau API key yang tidak diizinkan, `404` untuk data yang tidak ditemukan, dan `409` untuk konflik seperti stok tidak mencukupi.

---

Proyek ini dibuat untuk keperluan pembelajaran dan pengerjaan proyek backend Gamelab.
