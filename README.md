# ERP Hubb Konveksi

Aplikasi web internal untuk menggantikan Excel/Google Sheets Hubb Konveksi: proyek, produksi, gudang, pengiriman, penagihan, gaji mingguan, dan keuangan. Rencana lengkap ada di [PLAN.md](PLAN.md).

**Stack:** Next.js 16 (App Router) · TypeScript · Prisma 6 + PostgreSQL · Tailwind + shadcn/ui · login berbasis cookie (jose + bcrypt).

## Modul

| Menu | Isi |
|---|---|
| Dashboard | Omset, HPP, laba kotor/bersih (accrual atau cash basis), piutang, proyek berjalan, deadline, stok menipis, tren 6 bulan |
| Proyek | List & detail proyek, item (artikel × kain × warna × size), HPP otomatis, tarif jahit + riwayatnya, DP |
| Produksi | Cutting, laporan kerja harian (dasar gaji borongan & HPP), absensi harian, retur & perbaikan |
| Gudang | Stok bahan baku + kartu stok, stok opname, pembelian bahan (PO) |
| Pengiriman & Penagihan | Surat jalan (+ konfirmasi diterima), invoice gabungan beberapa proyek, pembayaran; cetak PDF |
| Keuangan | Arus kas, biaya operasional (kas harian), anggaran vs realisasi |
| SDM | Karyawan, penggajian mingguan + slip gaji |
| Master Data / Pengaturan | Pelanggan, supplier, produk, aset, daftar pilihan, info perusahaan, pengguna |

Dokumen (Invoice, Surat Jalan, Slip Gaji) dibuat sebagai halaman HTML A4 di `/cetak/...` lalu disimpan
sebagai PDF dari dialog cetak browser — tidak ada file yang disimpan di server.

## Menjalankan di komputer lokal

Butuh Node.js 22+ dan Docker.

```bash
npm install
cp .env.example .env        # lalu isi SESSION_SECRET dan SEED_OWNER_PASSWORD
npm run db:up               # Postgres lokal di port 55440
npm run db:migrate          # buat tabel
npm run db:seed             # pengaturan awal, daftar pilihan, akun owner pertama
npm run dev                 # http://localhost:3000
```

Login memakai `SEED_OWNER_EMAIL` dan `SEED_OWNER_PASSWORD` dari `.env`. Setelah masuk, ganti password lewat **Pengaturan › Pengguna**.

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Server development |
| `npm run build` / `npm start` | Build & jalankan versi produksi |
| `npm run typecheck` / `npm run lint` | Pemeriksaan kode |
| `npm run db:migrate` | Buat migrasi baru dari `prisma/schema.prisma` |
| `npm run db:seed` | Isi data awal (aman dijalankan berulang) |
| `npm run db:studio` | Lihat isi database di browser |
| `npm run import:excel -- "<folder>"` | Import data dari Excel lama (lihat di bawah) |

## Testing

**1. Pemeriksaan kode** (cepat, tanpa database):

```bash
npm run typecheck
npm run lint
```

**2. Uji end-to-end di browser** — semua alur dari login, proyek, produksi, gudang, invoice, gaji,
sampai dashboard (121 cek, ±1,5 menit). Butuh Docker (`npm run db:up`) dan Google Chrome.

```bash
npm run build          # wajib setiap kali kode berubah
npm run test:e2e       # semua fase
npm run test:e2e -- 5  # tampilkan hasil mulai fase 5 saja
```

Uji memakai database terpisah `erp_test` yang dikosongkan setiap kali dijalankan, dan server di port
3100 — data development di `.env` tidak tersentuh. Pakai Edge: `E2E_BROWSER=msedge npm run test:e2e`.
Skenario per fase ada di `e2e/fase0.mjs` … `e2e/fase7.mjs` (semua nama & angka fiktif);
screenshot tersimpan di `e2e/screenshots/`.

**3. Coba manual** — `npm run dev`, buka http://localhost:3000, login dengan akun owner dari `.env`.

## Struktur

```
prisma/schema.prisma          skema database (bertambah per fase)
prisma/seed.ts                data awal (daftar pilihan dari dropdown Excel lama)
src/proxy.ts                  arahkan ke /login bila belum punya sesi
src/lib/dal.ts                requireUser / requireRole — WAJIB di setiap halaman & server action
src/lib/nav.ts                menu + pembatasan per role
src/app/(app)/...             halaman setelah login
src/app/login/                halaman login & logout
src/app/api/health/           health check untuk Render
```

**Role:** Owner (semua, termasuk kelola pengguna) · Admin (semua kecuali pengguna) · Produksi (proyek, produksi, gudang, pengiriman).

## Import data dari Excel lama

Sekali saja, ke database yang belum berisi proyek. Folder harus berisi `Master Data.xlsx`,
`Operasional.xlsx`, dan `Pencatatan Keuangan.xlsx` (folder "hubb konveksi").

```bash
npm run import:excel -- "C:/path/ke/hubb konveksi" --dry-run   # cek dulu, tidak menyimpan
npm run import:excel -- "C:/path/ke/hubb konveksi"
```

Yang diimpor: info perusahaan, aset, pelanggan, supplier, karyawan, produk, proyek + item, biaya HPP
(baris "Jahit" menjadi tarif jahit proyek), DP, laporan kerja harian (ditandai sudah dibayar), dan saldo
awal kas. Catatan harian di folder "Hubb Konveksi 2" formatnya bebas per minggu, jadi tidak diimpor —
mulai dicatat langsung di aplikasi.

## Deploy (Render + Supabase, paket gratis)

1. **Supabase:** buat project baru (region Singapore). Ambil connection string **Session Pooler** (Project Settings › Database › Connect).
2. **GitHub:** push repo ini.
3. **Render:** New › Blueprint › pilih repo. `render.yaml` sudah mengatur build, health check, dan `SESSION_SECRET` acak. Isi `DATABASE_URL` dengan connection string dari langkah 1.
4. Setelah deploy pertama, jalankan seed sekali dari komputer lokal ke database Supabase:
   ```bash
   DATABASE_URL="<session-pooler-url>" SEED_OWNER_EMAIL=... SEED_OWNER_PASSWORD=... npm run db:seed
   ```

Catatan paket gratis:
- Render tertidur setelah 15 menit tanpa akses, jadi akses pertama sesudahnya lambat (±1 menit).
- Supabase di-pause bila aktivitas 7 hari terlalu sedikit; bisa di-*Resume* dari dashboard.

**Pindah akun/hosting:** Supabase hanya dipakai sebagai Postgres biasa (tanpa Supabase Auth/Storage/RLS), jadi cukup:

```bash
pg_dump --schema=public --no-owner --no-privileges "<url-lama>" > erp.sql
psql "<url-baru>" < erp.sql
```

lalu ganti `DATABASE_URL` di Render.
