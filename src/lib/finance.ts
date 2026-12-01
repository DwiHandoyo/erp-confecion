import "server-only";
import { db } from "./db";
import { PAYMENT_TYPE_LABEL } from "./labels";
import { getSettings } from "./settings";

export type CashEntry = {
  id: string;
  date: Date;
  kind: "Pemasukan" | "Pengeluaran" | "Pembelian";
  ref: string;
  description: string;
  amountIn: number;
  amountOut: number;
  href?: string;
};

/** Semua transaksi kas pada [from, to): pembayaran masuk, pengeluaran, pembelian bahan. */
export async function cashEntries(from: Date, to: Date): Promise<CashEntry[]> {
  const range = { gte: from, lt: to };
  const [payments, expenses, purchases] = await Promise.all([
    db.payment.findMany({
      where: { date: range },
      include: { customer: { select: { name: true } }, invoice: { select: { id: true, code: true } }, project: { select: { id: true, code: true } } },
    }),
    db.expense.findMany({ where: { date: range } }),
    db.purchase.findMany({ where: { date: range }, include: { supplier: { select: { name: true } }, items: { select: { total: true } } } }),
  ]);
  const entries: CashEntry[] = [
    ...payments.map((p) => ({
      id: p.id,
      date: p.date,
      kind: "Pemasukan" as const,
      ref: p.invoice?.code ?? p.project?.code ?? PAYMENT_TYPE_LABEL[p.type],
      description: `${PAYMENT_TYPE_LABEL[p.type]} · ${p.customer.name}${p.notes ? ` · ${p.notes}` : ""}`,
      amountIn: p.amount,
      amountOut: 0,
      href: p.invoice ? `/invoice/${p.invoice.id}` : p.project ? `/proyek/${p.project.id}` : undefined,
    })),
    ...expenses.map((e) => ({
      id: e.id,
      date: e.date,
      kind: "Pengeluaran" as const,
      ref: e.category,
      description: e.description,
      amountIn: 0,
      amountOut: e.amount,
      href: e.payrollId ? `/sdm/gaji/${e.payrollId}` : undefined,
    })),
    ...purchases.map((p) => ({
      id: p.id,
      date: p.date,
      kind: "Pembelian" as const,
      ref: p.code,
      description: `Pembelian bahan · ${p.supplier.name}`,
      amountIn: 0,
      amountOut: p.items.reduce((s, i) => s + i.total, 0),
      href: `/gudang/pembelian/${p.id}`,
    })),
  ];
  return entries.sort((a, b) => a.date.getTime() - b.date.getTime() || a.kind.localeCompare(b.kind));
}

/** Saldo kas pada awal tanggal `at` = saldo awal (Pengaturan) + semua transaksi sejak tanggal saldo awal. */
export async function cashBalanceAt(at: Date): Promise<{ balance: number; openingDate: Date }> {
  const s = await getSettings();
  if (at <= s.openingCashDate) return { balance: s.openingCashBalance, openingDate: s.openingCashDate };
  const entries = await cashEntries(s.openingCashDate, at);
  const net = entries.reduce((sum, e) => sum + e.amountIn - e.amountOut, 0);
  return { balance: s.openingCashBalance + net, openingDate: s.openingCashDate };
}
