# ERP Hubb Konveksi

Aplikasi web internal untuk menggantikan Excel/Google Sheets Hubb Konveksi: proyek, produksi, gudang, pengiriman, penagihan, gaji mingguan, dan keuangan. Rencana lengkap ada di [PLAN.md](PLAN.md).

**Stack:** Next.js 16 (App Router) · TypeScript · Prisma 6 + PostgreSQL · Tailwind + shadcn/ui · login berbasis cookie (jose + bcrypt).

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

## Struktur

```
prisma/schema.prisma          skema database (bertambah per fase)
prisma/seed.ts                data awal (daftar pilihan dari dropdown Excel lama)
src/proxy.ts                  arahkan ke /login bila belum punya sesi
src/lib/dal.ts                requireUser / requireRole — WAJIB di setiap halaman & server action
src/lib/nav.ts                menu + fase; CURRENT_PHASE menentukan menu yang aktif
src/app/(app)/...             halaman setelah login
src/app/login/                halaman login & logout
src/app/api/health/           health check untuk Render
```

**Role:** Owner (semua, termasuk kelola pengguna) · Admin (semua kecuali pengguna) · Produksi (proyek, produksi, gudang, pengiriman).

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
