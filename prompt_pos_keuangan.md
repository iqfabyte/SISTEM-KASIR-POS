# Prompt Final: Sistem Kasir (POS) & Manajemen Keuangan Lokal

Salin seluruh isi dokumen ini dan jalankan di Antigravity sebagai instruksi utama proyek.

---

## Peran & Tujuan
Bertindaklah sebagai Senior Full-Stack Developer. Bangun aplikasi web **Sistem Kasir (POS) dan Manajemen Keuangan** berbasis **localhost** yang siap pakai untuk operasional harian toko, cepat, responsif, dan memiliki tampilan modern.

---

## Tech Stack & Arsitektur
- **Framework:** Next.js (App Router) dengan TypeScript
- **Styling & UI:** Tailwind CSS + Lucide React icons (desain bersih, kontras tinggi, nyaman digunakan di layar laptop/tablet kasir)
- **Database Lokal:** SQLite menggunakan `better-sqlite3` dan **Drizzle ORM** (ringan, cepat, disimpan sebagai satu file lokal `pos.db` di root proyek)
- **Validasi:** Zod untuk validasi form dan Server Actions / API Routes
- **State Management:** Zustand untuk state keranjang belanja di halaman Kasir
- **Notifikasi:** `sonner` (atau toast notification ringan) untuk feedback aksi pengguna

---

## Struktur Modul & Kelengkapan Fitur

### 1. Dashboard (`/`)
- **Kartu Ringkasan Hari Ini:**
  - Omzet Penjualan Hari Ini
  - Laba Kotor Hari Ini (`Total Penjualan - Total HPP`)
  - Total Transaksi Berhasil
  - Total Pengeluaran Operasional Hari Ini
- **Peringatan Stok Menipis:** Daftar produk dengan `stok <= 5` lengkap dengan tombol pintas ke halaman Produk.
- **Grafik Omzet 7 Hari Terakhir:** Bar chart sederhana (bisa menggunakan `recharts` atau bar chart CSS).

### 2. Halaman Kasir / POS (`/pos`)
- **Layout 2 Kolom:**
  - **Kiri (Katalog):** Input pencarian *real-time* (mendukung nama produk atau scan SKU/barcode), filter kategori (tab/pill), dan grid kartu produk (nama, harga jual, sisa stok).
  - **Kanan (Keranjang):** Daftar item terpilih, tombol `+/-` kuantitas, tombol hapus item, input diskon (nominal Rp atau %), serta catatan opsional per transaksi.
- **Kalkulasi Otomatis:** Subtotal, Diskon, dan Total Akhir dalam format Rupiah (`Rp`).
- **Modal Pembayaran:**
  - Pilihan metode bayar: `Tunai`, `QRIS`, `Transfer`.
  - Input nominal uang diterima + tombol cepat (`Uang Pas`, `Rp 20.000`, `Rp 50.000`, `Rp 100.000`).
  - Kalkulasi **Kembalian** otomatis.
- **Transaksi Atomik:** Saat transaksi diselesaikan, wajib menggunakan **database transaction** SQLite untuk menyimpan header transaksi, detail item, dan mengurangi stok produk secara aman.
- **Struk Belanja (Thermal Print Ready):**
  - Komponen struk yang dioptimalkan dengan CSS `@media print` untuk kertas printer thermal **58mm / 80mm**.
  - Tombol **Cetak Struk** dan **Transaksi Baru** langsung muncul setelah pembayaran berhasil.

### 3. Manajemen Produk & Kategori (`/products`)
- **Produk (CRUD lengkap):** Nama Produk, SKU/Barcode, Kategori, **Harga Modal (HPP)**, **Harga Jual**, dan Stok.
- **Kategori (CRUD sederhana):** Kelola kategori produk untuk memudahkan filter di halaman kasir.
- **Filter & Pencarian:** Cari berdasarkan nama/SKU dan filter berdasarkan kategori.

### 4. Keuangan & Arus Kas (`/finance`)
- **Pencatatan Arus Kas Non-Penjualan:** CRUD pemasukan & pengeluaran operasional (Tanggal, Tipe: `Masuk` / `Keluar`, Kategori seperti Listrik/Gaji/Belanja Bahan/Modal, Nominal, Keterangan).
- **Laporan Laba/Rugi Bersih:** Filter berdasarkan rentang tanggal (Hari ini, 7 hari, Bulan ini, atau Custom) dengan rumus:
  $$\text{Laba Bersih} = (\text{Total Penjualan} - \text{Total HPP}) - \text{Total Pengeluaran} + \text{Pemasukan Lain}$$

### 5. Riwayat Transaksi (`/transactions`)
- Tabel semua transaksi dengan pencarian nomor invoice dan filter rentang tanggal.
- Modal detail transaksi (daftar item, harga saat transaksi, metode bayar, status).
- Fitur **Cetak Ulang Struk**.
- Fitur **Batalkan Transaksi (Void):** Mengubah status menjadi `void` dan otomatis mengembalikan stok produk ke inventory menggunakan database transaction.

### 6. Pengaturan & Backup Lokal (`/settings`)
- **Profil Toko:** Nama Toko, Alamat, Nomor HP, dan Pesan Footer Struk (terhubung otomatis ke cetakan struk).
- **Backup Database:** Tombol satu klik untuk mengunduh file `pos.db` langsung melalui API Route.
- **Ekspor Laporan:** Tombol ekspor data transaksi / arus kas ke file **CSV**.

---

## Skema Database SQLite (Drizzle ORM)

Rancang minimal 6 tabel berikut di `src/db/schema.ts`:
1. `settings` (`id`, `storeName`, `address`, `phone`, `receiptFooter`, `updatedAt`)
2. `categories` (`id`, `name`)
3. `products` (`id`, `categoryId`, `sku`, `name`, `costPrice`, `sellingPrice`, `stock`, `createdAt`, `updatedAt`)
4. `transactions` (`id`, `invoiceNumber`, `subtotal`, `discount`, `total`, `totalCost`, `paymentMethod`, `paidAmount`, `changeAmount`, `status` [`completed` | `void`], `note`, `createdAt`)
5. `transactionItems` (`id`, `transactionId`, `productId`, `productName`, `quantity`, `costPrice`, `sellingPrice`, `subtotal`)
6. `cashFlows` (`id`, `type` [`in` | `out`], `category`, `amount`, `description`, `date`, `createdAt`)

---

## Instruksi Pengerjaan Bertahap
1. **Inisialisasi & Konfigurasi:** Siapkan dependensi (`better-sqlite3`, `drizzle-orm`, `drizzle-kit`, `zod`, `zustand`, `lucide-react`, `sonner`, `recharts`) dan konfigurasi database SQLite (`src/db/index.ts`).
2. **Skema & Seeding:** Buat `src/db/schema.ts`, push skema ke `pos.db`, dan buat `src/db/seed.ts` berisi data contoh (pengaturan toko default, 4 kategori, dan 10 produk contoh) agar aplikasi langsung bisa diuji.
3. **Helper & Layout:** Buat utility formatter Rupiah (`formatRupiah`), generator nomor invoice (`INV-YYYYMMDD-XXXX`), dan Sidebar navigasi yang persisten di semua halaman.
4. **Implementasi Modul:** Bangun setiap halaman dan Server Actions/API Routes secara berurutan mulai dari `/products` → `/pos` → `/transactions` → `/finance` → `/` (Dashboard) → `/settings`.
5. **Verifikasi Akhir:** Pastikan tidak ada error TypeScript, seluruh operasi CRUD dan transaksi atomik berjalan lancar, serta layout cetak struk berfungsi dengan baik saat `window.print()` dipanggil.