# Postman ? Sistem Inventaris Sekolah

## Mulai

1. Jalankan server dari folder backend:
   ```powershell
   Set-Location -LiteralPath 'C:\Users\ASUS\OneDrive\Documents\dafi\Magang Gamelab\[PROYEK] - Web Back End - Sistem Inventaris Sekolah\Backend Sistem Inventaris Sekolah'
   npm.cmd run dev
   ```
2. Import `Sistem-Inventaris-Sekolah.postman_collection.json` dan `Local-Development.postman_environment.example.json`.
3. Pilih environment `Local Development`; pastikan `baseUrl` mengarah ke `http://localhost:3000`.
4. Isi kredensial user dan admin pada environment. Jangan menyimpan secret nyata di file collection.

## Urutan loan sampai return

1. Login user dan admin supaya `userToken` dan `adminToken` terisi.
2. Siapkan kategori dan barang aktif melalui folder Categories dan Items; stok barang minimal satu.
3. Pada folder Loans: kirim `User - Submit Loan` (status pending), `Admin - Approve Loan` (status approved dan stok berkurang), lalu `Admin - Mark Loan Borrowed` (status borrowed; jatuh tempo default 7 hari).
4. Pada folder Returns: kirim `User - Submit Return`, lalu `Admin - Verify Return` untuk mengembalikan stok dan menutup loan sebagai returned.
5. Jalankan folder Cleanup paling akhir. Request di folder tersebut mengarsipkan data uji.

Collection menyimpan ID hasil pembuatan ke environment otomatis. Endpoint loan ada di `/api/loans`; dokumentasi interaktif tersedia di `http://localhost:3000/api-docs`.
