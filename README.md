# Sistem Kasir (POS) & Manajemen Keuangan

Aplikasi **Point of Sale (POS)** dan **Manajemen Keuangan Toko** berbasis web yang berjalan secara lokal menggunakan **Next.js (App Router)**, **SQLite (`better-sqlite3`)**, dan **Drizzle ORM**.

Cocok untuk toko ritel, warung, minimarket, atau UMKM yang membutuhkan sistem kasir cepat, pencatatan stok & HPP, arus kas operasional, cetak struk thermal, serta laporan keuangan — tanpa ketergantungan pada server database eksternal atau cloud.

---

## Fitur Utama

- **Autentikasi & Hak Akses (Role-Based)**
  - Login dengan akun **Admin** dan **Kasir**.
  - Sesi login tersimpan aman di database SQLite menggunakan cookie (`pos_session`).
  - Admin memiliki akses penuh ke seluruh menu; Kasir fokus pada halaman **Kasir (POS)** dan **Riwayat Transaksi**.
- **Dashboard Admin**
  - Ringkasan omzet, laba kotor (`Total Penjualan - Total HPP`), jumlah transaksi berhasil, dan pengeluaran hari ini.
  - Grafik omzet 7 hari terakhir (Recharts).
  - Peringatan stok menipis (stok `<= 5`) dan daftar transaksi terbaru.
- **Kasir (POS)**
  - Katalog produk dengan foto, pencarian cepat, dan filter kategori.
  - Keranjang belanja responsif (Zustand), dukungan diskon, pilihan metode bayar (**Tunai**, **QRIS**, **Transfer**), hitung kembalian otomatis, dan catatan transaksi.
  - Cetak struk belanja thermal (**58mm** / **80mm**) langsung dari browser.
- **Manajemen Produk & Kategori**
  - CRUD kategori dan produk lengkap dengan SKU, harga modal (HPP), harga jual, dan stok.
  - Upload gambar produk (JPEG, PNG, WebP, GIF, maks. 3 MB) tersimpan lokal di folder `uploads/products/`.
- **Riwayat Transaksi**
  - Daftar transaksi dengan detail item, cetak ulang struk, serta dukungan pembatalan (**Void**).
- **Manajemen Keuangan & Arus Kas**
  - Pencatatan arus kas masuk & keluar operasional (listrik, belanja bahan, pemasukan lain, dll.).
  - Laporan penjualan, HPP, dan laba.
  - **Ekspor CSV** transaksi (`/api/export/transactions`) dan arus kas (`/api/export/cash-flows`) dengan filter rentang tanggal.
- **Manajemen Akun & Kasir**
  - Kelola akun Admin dan Kasir (tambah, ubah, aktif/nonaktifkan).
- **Pengaturan Toko & Backup Database**
  - Ubah nama toko, alamat, nomor telepon, dan footer struk.
  - Unduh backup database SQLite (`pos.db`) langsung dari aplikasi (khusus Admin, `/api/backup`).

---

## Tech Stack

- **Framework:** [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
- **UI:** [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/), [Lucide Icons](https://lucide.dev/), [Sonner](https://sonner.emilkowal.ski/)
- **Grafik:** [Recharts](https://recharts.org/)
- **State Management:** [Zustand](https://zustand-demo.pmnd.rs/)
- **Validasi:** [Zod](https://zod.dev/)
- **Database:** [SQLite](https://www.sqlite.org/) via [`better-sqlite3`](https://github.com/WiseLibs/better-sqlite3)
- **ORM:** [Drizzle ORM](https://orm.drizzle.team/) & `drizzle-kit`
- **Bahasa:** TypeScript

---

## Prasyarat

Pastikan perangkat Anda sudah terpasang:

- **Node.js** versi **22 LTS** atau lebih baru (mendukung Node 22 & Node 24 — sesuai syarat `better-sqlite3@13.2.0`: `>=22`)
- **npm** (biasanya sudah ikut terpasang bersama Node.js)
- **Git**

> **Catatan Windows:** Proyek ini sudah menggunakan `better-sqlite3@^13.2.0` yang menyertakan *prebuilt binary* bawaan (`win32-x64.node` dan `win32-arm64.node`) serta tidak memiliki skrip `node-gyp` otomatis, sehingga Anda **tidak perlu** menginstal Visual Studio Build Tools. Gunakan `npm ci` saat instalasi agar versi dependensi sesuai dengan `package-lock.json`.

---

## Panduan Instalasi (Lokal)

### 1. Clone Repository

```bash
git clone https://github.com/iqfabyte/SISTEM-KASIR-POS.git
cd SISTEM-KASIR-POS
```

### 2. Install Dependensi

```bash
npm ci
```

*(Anda juga bisa memakai `npm install`, namun `npm ci` lebih disarankan agar tepat mengikuti versi di `package-lock.json`.)*

### 3. Inisialisasi Database SQLite

Buat file database `pos.db` dan sinkronkan skema tabel dari Drizzle:

```bash
npm run db:push
```

### 4. Isi Data Awal (Seed)

Isi data contoh (pengaturan toko, akun default, kategori, 10 produk beserta gambar contoh, 8 transaksi 7 hari terakhir, dan arus kas contoh):

```bash
npm run db:seed
```

### 5. Jalankan Aplikasi

Mode pengembangan (*development*):

```bash
npm run dev
```

Buka browser dan akses: **http://localhost:3000**

---

## Akun Login Default (Hasil Seed)

| Role | Username | Password |
| :--- | :--- | :--- |
| **Admin** | `admin` | `admin123` |
| **Kasir** | `kasir1` | `kasir123` |
| **Kasir** | `kasir2` | `kasir123` |

> **Penting:** Segera ganti password akun default melalui menu **Akun & Kasir** setelah aplikasi digunakan secara nyata.

---

## Menjalankan Mode Produksi

```bash
npm run build
npm run start
```

Aplikasi akan berjalan di **http://localhost:3000** (atau port sesuai konfigurasi `PORT`).

---

## Daftar Perintah (`npm scripts`)

| Perintah | Fungsi |
| :--- | :--- |
| `npm run dev` | Menjalankan server development Next.js |
| `npm run build` | Membangun aplikasi untuk produksi |
| `npm run start` | Menjalankan hasil build produksi |
| `npm run lint` | Menjalankan pemeriksaan ESLint |
| `npm run db:push` | Sinkronisasi skema `src/db/schema.ts` ke database `pos.db` |
| `npm run db:seed` | Menjalankan seed data awal (`src/db/seed.ts`) |
| `npm run db:studio` | Membuka Drizzle Studio untuk melihat/mengelola isi database |

---

## Struktur Direktori

```text
├── src/
│   ├── app/
│   │   ├── actions/       # Server Actions (auth, finance, products, settings, transactions, users)
│   │   ├── api/           # Route Handlers (backup DB, export CSV, upload & serve gambar produk)
│   │   ├── finance/       # Halaman Keuangan & Arus Kas
│   │   ├── login/         # Halaman Login
│   │   ├── pos/           # Halaman Kasir (POS)
│   │   ├── products/      # Halaman Produk & Kategori
│   │   ├── settings/      # Halaman Pengaturan Toko & Backup
│   │   ├── transactions/  # Halaman Riwayat Transaksi
│   │   ├── users/         # Halaman Manajemen Akun & Kasir
│   │   ├── layout.tsx     # Root Layout & Sidebar
│   │   └── page.tsx       # Dashboard Admin
│   ├── components/        # Komponen UI client & cetak struk thermal
│   ├── db/                # Koneksi SQLite, skema Drizzle, dan seed script
│   ├── lib/               # Helper autentikasi, format, validasi, upload, dan query data
│   ├── store/             # Zustand store untuk keranjang POS
│   └── proxy.ts           # Proxy pengecekan cookie sesi login
├── uploads/products/      # Penyimpanan lokal gambar produk (termasuk aset contoh seed)
├── drizzle.config.ts      # Konfigurasi Drizzle Kit (SQLite ./pos.db)
└── next.config.ts         # Konfigurasi Next.js
```

---

## Troubleshooting (Windows)

### Error `better-sqlite3` / `node-gyp` meminta Visual Studio Build Tools

Error ini terjadi bila yang terpasang adalah `better-sqlite3` versi **12.x atau lebih lama**, karena versi lama masih menjalankan `prebuild-install || node-gyp rebuild --release`.

Pada repository ini, `package.json` sudah memakai **`better-sqlite3@^13.2.0`** (`gypfile: false`, tanpa skrip `install`, dan sudah menyertakan prebuild `win32-x64.node` / `win32-arm64.node`).

Langkah perbaikan:

1. Pastikan menggunakan Node.js **22+** (64-bit `x64` atau `arm64`):
   ```bash
   node -v
   node -p "process.arch"
   ```
2. Pastikan repo sudah terbaru, lalu bersihkan instalasi lama dan install ulang sesuai `package-lock.json`:
   ```powershell
   git pull origin main
   Remove-Item -Recurse -Force node_modules
   npm ci
   ```
3. Pastikan versi `better-sqlite3` yang terpasang adalah `13.2.0` (atau `>=13`):
   ```bash
   npm ls better-sqlite3
   ```
   Jika muncul versi `12.x` atau lebih lama, perbarui dengan:
   ```bash
   npm install better-sqlite3@^13.2.0
   ```
4. *(Alternatif jika tetap ingin compile dari source, misalnya di arsitektur non-`x64`/`arm64`)*: install **Visual Studio Build Tools** dengan workload **Desktop development with C++**, atau gunakan **Node.js 22 LTS**.

### Error `npm.ps1 cannot be loaded` di PowerShell

Jika PowerShell memblokir `npm`, gunakan `npm.cmd` (misalnya `npm.cmd ci`, `npm.cmd run dev`) atau jalankan perintah lewat **Command Prompt (cmd)**.

---

## Catatan Penting

- File database lokal (`pos.db`, `pos.db-wal`, `pos.db-shm`) sudah dimasukkan ke `.gitignore` agar data transaksi lokal Anda tidak ikut ter-push ke GitHub.
- Gambar produk yang diunggah disimpan di folder lokal `uploads/products/`. Lakukan backup folder `uploads/products/` secara berkala bersamaan dengan backup `pos.db`.
- Karena aplikasi ini menggunakan SQLite lokal (`better-sqlite3`) dan penyimpanan file lokal (`uploads/products/`), deployment disarankan pada **komputer lokal / mini PC toko / VPS** dengan persistent disk (bukan platform serverless stateless).
