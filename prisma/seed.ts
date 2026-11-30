/**
 * Data awal. Aman dijalankan berulang kali: hanya menambah yang belum ada.
 * - Pengaturan perusahaan (hanya nama + syarat invoice; sisanya diisi lewat halaman Pengaturan)
 * - Daftar pilihan, diambil dari dropdown di Excel lama
 * - Akun owner pertama (hanya bila belum ada pengguna sama sekali)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const INVOICE_TERMS = [
  "Pelunasan wajib dilakukan maksimal H+3 setelah barang diterima.",
  "Segala bentuk komplain terkait cacat produksi mayor (salah potong/jahit) diterima maksimal 1x24 jam setelah barang diterima dengan menyertakan bukti.",
  "Garansi tidak berlaku untuk kesalahan yang telah disetujui oleh klien pada desain akhir (contoh: salah desain, salah size chart).",
  "Terdapat toleransi ukuran jahit ± 1-2 cm dari size chart yang disetujui.",
].join("\n");

const LOOKUPS: Record<string, string[]> = {
  KAIN: ["Twill", "Twill Hanami", "Linen", "Pique", "Toyobo", "Seersucker", "Combed"],
  WARNA: ["Hitam", "Putih", "Navy", "Dark Navy", "Beige", "Coklat", "Abu", "Milo"],
  SIZE: ["S", "M", "L", "XL", "XXL", "All Size"],
  JENIS_PRODUK: ["Kemeja", "Celana", "Kaos", "Pouch"],
  SATUAN: ["pcs", "meter", "yard", "roll", "kg", "lusin", "cone"],
  KATEGORI_BAHAN: ["Kain", "Benang Jahit", "Benang Obras", "Kancing", "Plastik", "Aksesoris"],
  JABATAN: ["Penjahit Borongan", "Finishing", "Cutting", "QC", "Admin"],
  JENIS_PEKERJAAN: ["Jahit", "Make up", "Obras", "Lubang Kancing", "Pasang Kancing", "Sample"],
  KATEGORI_OPEX: [
    "Gaji Borongan",
    "Gaji Harian",
    "Uang Makan",
    "Sewa",
    "Listrik & Internet",
    "Air PDAM",
    "Air Galon",
    "Marketing",
    "Transportasi",
    "Alat Tulis Kantor",
    "Biaya Perbaikan",
    "Maintenance",
    "Benang Jahit",
    "Benang Obras",
    "Beras",
    "Kredit Alat Baru",
    "Meja Potong",
    "Lain-lain",
  ],
};

async function main() {
  await db.setting.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, companyName: "Hubb Konveksi", invoiceTerms: INVOICE_TERMS },
  });

  let added = 0;
  for (const [group, values] of Object.entries(LOOKUPS)) {
    for (const [i, value] of values.entries()) {
      const exists = await db.lookup.findUnique({ where: { group_value: { group, value } } });
      if (!exists) {
        await db.lookup.create({ data: { group, value, sortOrder: (i + 1) * 10 } });
        added++;
      }
    }
  }
  console.log(`Daftar pilihan: ${added} nilai baru ditambahkan`);

  if ((await db.user.count()) === 0) {
    const email = process.env.SEED_OWNER_EMAIL?.trim().toLowerCase();
    const password = process.env.SEED_OWNER_PASSWORD;
    if (!email || !password || password.length < 8) {
      throw new Error("Isi SEED_OWNER_EMAIL dan SEED_OWNER_PASSWORD (min. 8 karakter) di .env");
    }
    await db.user.create({
      data: {
        name: process.env.SEED_OWNER_NAME?.trim() || "Owner",
        email,
        passwordHash: await bcrypt.hash(password, 12),
        role: "OWNER",
      },
    });
    console.log(`Akun owner dibuat: ${email}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
