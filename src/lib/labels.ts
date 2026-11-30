// Label tampilan untuk enum database.

export const SERVICE_LABEL = { CMT: "CMT", FOB: "FOB" } as const;

export const WAGE_LABEL = { BORONGAN: "Borongan", HARIAN: "Harian" } as const;

export const PROJECT_STATUS_LABEL = {
  NEGOSIASI: "Negosiasi",
  WAITING_LIST: "Waiting List",
  PRODUKSI: "Produksi",
  SELESAI: "Selesai",
  DIKIRIM: "Dikirim",
} as const;

export const PROGRESS_LABEL = {
  CUTTING: "Proses Cutting",
  JAHIT: "Proses Jahit",
  OBRAS: "Obras",
  QC: "QC",
  FINISHING: "Finishing",
  SELESAI: "Selesai",
} as const;

export const COST_LABEL = {
  MATERIAL: "Material Cost",
  LABOR: "Labor Cost",
  PACKAGING: "Packaging Cost",
  OTHER: "Other Cost",
} as const;

export const PAYMENT_TYPE_LABEL = {
  DP: "DP",
  TERMIN: "Termin",
  PELUNASAN: "Pelunasan",
  BONUS: "Bonus",
  LAINNYA: "Pendapatan lainnya",
} as const;

export const RETURN_ACTION_LABEL = { PERBAIKAN: "Perbaikan", GANTI_BARU: "Ganti Baru", REFUND: "Refund" } as const;

export const RETURN_STATUS_LABEL = {
  MENUNGGU_BARANG: "Menunggu Barang",
  PROSES_PERBAIKAN: "Proses Perbaikan",
  SELESAI: "Selesai",
  DIKIRIM_KEMBALI: "Dikirim Kembali",
} as const;

export const DELIVERY_STATUS_LABEL = { DIKIRIM: "Dikirim", DITERIMA: "Diterima" } as const;

export const MOVE_TYPE_LABEL = { IN: "Masuk", OUT: "Keluar", ADJUST: "Penyesuaian" } as const;

export const toOptions = <T extends Record<string, string>>(labels: T) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

/** Tier pelanggan berdasarkan total omzet (sheet Data Pelanggan). */
export function customerTier(omzet: number): string {
  if (omzet >= 100_000_000) return "🥇 Gold";
  if (omzet >= 10_000_000) return "🥈 Silver";
  if (omzet > 0) return "🥉 Bronze";
  return "–";
}
