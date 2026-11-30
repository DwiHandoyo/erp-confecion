import "server-only";
import type { Prisma } from "@prisma/client";
import { romanMonth } from "./dates";

type Tx = Prisma.TransactionClient;

/** Naikkan counter secara atomik dan kembalikan nilai barunya. */
async function next(tx: Tx, key: string): Promise<number> {
  const row = await tx.counter.upsert({
    where: { key },
    update: { value: { increment: 1 } },
    create: { key, value: 1 },
  });
  return row.value;
}

const pad = (n: number, len: number) => String(n).padStart(len, "0");
const yy = (d: Date) => String(d.getUTCFullYear()).slice(-2);
const mm = (d: Date) => pad(d.getUTCMonth() + 1, 2);
const ym = (d: Date) => `${d.getUTCFullYear()}-${mm(d)}`;

/** Format nomor dokumen mengikuti yang sudah dipakai di Excel/PDF lama. */
export const codes = {
  customer: async (tx: Tx) => `CST-${pad(await next(tx, "CST"), 3)}`,
  supplier: async (tx: Tx) => `SUP-${pad(await next(tx, "SUP"), 3)}`,
  employee: async (tx: Tx) => `KR-${pad(await next(tx, "KR"), 3)}`,
  product: async (tx: Tx) => `PRD-${pad(await next(tx, "PRD"), 3)}`,
  material: async (tx: Tx) => `BHN-${pad(await next(tx, "BHN"), 3)}`,

  /** HUBB-0001/IX/26/0001 — urutan total / bulan romawi / tahun / urutan di bulan itu. */
  project: async (tx: Tx, d: Date) =>
    `HUBB-${pad(await next(tx, "PROJECT"), 4)}/${romanMonth(d)}/${yy(d)}/${pad(await next(tx, `PROJECT-${ym(d)}`), 4)}`,

  /** PO/HUBB-0001/VI/26/0001 */
  purchase: async (tx: Tx, d: Date) =>
    `PO/HUBB-${pad(await next(tx, "PO"), 4)}/${romanMonth(d)}/${yy(d)}/${pad(await next(tx, `PO-${ym(d)}`), 4)}`,

  /** HUBB/SJ/10/25/0001 */
  delivery: async (tx: Tx, d: Date) => `HUBB/SJ/${mm(d)}/${yy(d)}/${pad(await next(tx, `SJ-${ym(d)}`), 4)}`,

  /** HUBB/INV/10/2025/0001 */
  invoice: async (tx: Tx, d: Date) =>
    `HUBB/INV/${mm(d)}/${d.getUTCFullYear()}/${pad(await next(tx, `INV-${ym(d)}`), 4)}`,

  /** RETUR-XII/26/0001 */
  return: async (tx: Tx, d: Date) => `RETUR-${romanMonth(d)}/${yy(d)}/${pad(await next(tx, `RETUR-${ym(d)}`), 4)}`,
};
