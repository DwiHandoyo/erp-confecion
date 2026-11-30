/** Grup daftar pilihan. Nilai awal diambil dari dropdown di Excel lama (lihat prisma/seed.ts). */
export const LOOKUP_GROUPS = [
  { key: "KAIN", slug: "kain", label: "Jenis Kain" },
  { key: "WARNA", slug: "warna", label: "Warna" },
  { key: "SIZE", slug: "size", label: "Size" },
  { key: "JENIS_PRODUK", slug: "jenis-produk", label: "Jenis Produk" },
  { key: "SATUAN", slug: "satuan", label: "Satuan" },
  { key: "KATEGORI_BAHAN", slug: "kategori-bahan", label: "Kategori Bahan" },
  { key: "JABATAN", slug: "jabatan", label: "Jabatan" },
  { key: "JENIS_PEKERJAAN", slug: "jenis-pekerjaan", label: "Jenis Pekerjaan" },
  { key: "KATEGORI_OPEX", slug: "kategori-opex", label: "Kategori Biaya (OPEX)" },
] as const;

export type LookupGroupKey = (typeof LOOKUP_GROUPS)[number]["key"];

export function findLookupGroup(slugOrKey: string | undefined) {
  return LOOKUP_GROUPS.find((g) => g.slug === slugOrKey || g.key === slugOrKey);
}
