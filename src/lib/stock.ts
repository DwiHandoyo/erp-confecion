import "server-only";
import type { Material, StockMove } from "@prisma/client";
import { db } from "./db";

/** Perubahan stok bertanda dari satu mutasi. */
export const signedQty = (m: Pick<StockMove, "type" | "qty">) => (m.type === "OUT" ? -m.qty : m.qty);

/** Pembulatan tampilan agar 0.1 + 0.2 tidak tampil 0.30000000000000004. */
export const roundQty = (n: number) => Math.round(n * 1000) / 1000;

export type StockStatus = "AMAN" | "MENIPIS" | "HABIS";

export function stockStatus(stock: number, min: number): StockStatus {
  if (stock <= 0) return "HABIS";
  if (stock <= min) return "MENIPIS";
  return "AMAN";
}

export const STOCK_STATUS_LABEL: Record<StockStatus, string> = { AMAN: "Aman", MENIPIS: "Menipis", HABIS: "Habis" };

export type MaterialStock = Material & {
  stockIn: number;
  stockOut: number;
  adjust: number;
  stock: number;
  value: number;
  status: StockStatus;
};

/** Stok semua bahan: stok awal + masuk − keluar ± penyesuaian (Stok Bahan Baku). */
export async function getMaterialStocks(activeOnly = false): Promise<MaterialStock[]> {
  const [materials, sums] = await Promise.all([
    db.material.findMany({ where: activeOnly ? { active: true } : {}, orderBy: [{ active: "desc" }, { name: "asc" }] }),
    db.stockMove.groupBy({ by: ["materialId", "type"], _sum: { qty: true } }),
  ]);
  return materials.map((m) => {
    const sum = (type: StockMove["type"]) =>
      sums.find((s) => s.materialId === m.id && s.type === type)?._sum.qty ?? 0;
    const stockIn = sum("IN");
    const stockOut = sum("OUT");
    const adjust = sum("ADJUST");
    const stock = roundQty(m.openingStock + stockIn - stockOut + adjust);
    return {
      ...m,
      stockIn: roundQty(stockIn),
      stockOut: roundQty(stockOut),
      adjust: roundQty(adjust),
      stock,
      value: Math.round(Math.max(stock, 0) * m.lastPrice),
      status: stockStatus(stock, m.minStock),
    };
  });
}

export async function getMaterialStock(id: string): Promise<number> {
  const m = await db.material.findUnique({ where: { id } });
  if (!m) return 0;
  const moves = await db.stockMove.findMany({ where: { materialId: id }, select: { type: true, qty: true } });
  return roundQty(m.openingStock + moves.reduce((s, x) => s + signedQty(x), 0));
}
