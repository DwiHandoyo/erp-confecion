const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(value: number | string | { toString(): string } | null | undefined): string {
  return rupiah.format(Number(value ?? 0));
}

export const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"] as const;

export const ROLE_LABEL = {
  OWNER: "Owner",
  ADMIN: "Admin",
  PRODUKSI: "Produksi",
} as const;
