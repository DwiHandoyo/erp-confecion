import "server-only";
import { invoiceInclude, invoiceTotals } from "./billing";
import { db } from "./db";
import { addDays, monthRange, today } from "./dates";
import { cashEntries } from "./finance";
import { getProjects } from "./projects";
import { getMaterialStocks } from "./stock";

/**
 * Laba (accrual): omset & HPP dari proyek yang masuk di bulan itu; OPEX = biaya operasional bulan itu
 * KECUALI "Gaji Borongan", karena upah borongan sudah dihitung di HPP (tidak dihitung dua kali).
 */
export const LABOR_IN_HPP_CATEGORY = "Gaji Borongan";

export async function accrualMonth(year: number, month: number, customerId?: string) {
  const { start, end } = monthRange(year, month);
  const projects = await getProjects({ entryDate: { gte: start, lt: end }, ...(customerId && { customerId }) });
  const omset = projects.reduce((s, p) => s + p.summary.omset, 0);
  const hpp = projects.reduce((s, p) => s + p.summary.hpp, 0);
  const opexRows = await db.expense.groupBy({
    by: ["category"],
    where: { date: { gte: start, lt: end }, category: { not: LABOR_IN_HPP_CATEGORY } },
    _sum: { amount: true },
  });
  const opex = opexRows.reduce((s, r) => s + (r._sum.amount ?? 0), 0);
  return { projects, omset, hpp, grossProfit: omset - hpp, opex, netProfit: omset - hpp - opex };
}

export async function cashMonth(year: number, month: number, customerId?: string) {
  const { start, end } = monthRange(year, month);
  const entries = await cashEntries(start, end);
  const cashIn = customerId
    ? (await db.payment.aggregate({ where: { date: { gte: start, lt: end }, customerId }, _sum: { amount: true } }))._sum.amount ?? 0
    : entries.reduce((s, e) => s + e.amountIn, 0);
  const cashOut = entries.reduce((s, e) => s + e.amountOut, 0);
  return { cashIn, cashOut, net: cashIn - cashOut };
}

export async function receivables(customerId?: string) {
  const invoices = await db.invoice.findMany({ where: { status: "TERBIT", ...(customerId && { customerId }) }, include: invoiceInclude });
  const now = today();
  const open = invoices.map((inv) => ({ inv, t: invoiceTotals(inv) })).filter((x) => x.t.remaining > 0);
  return {
    total: open.reduce((s, x) => s + x.t.remaining, 0),
    count: open.length,
    overdue: open.filter((x) => x.inv.dueDate && x.inv.dueDate < now),
  };
}

export async function productionOverview(customerId?: string) {
  const running = await getProjects({ status: { in: ["WAITING_LIST", "PRODUKSI"] }, ...(customerId && { customerId }) });
  const now = today();
  const soon = addDays(now, 7);
  const deadlines = running
    .filter((r) => r.project.deadline && r.project.deadline <= soon)
    .sort((a, b) => a.project.deadline!.getTime() - b.project.deadline!.getTime());
  return {
    count: running.length,
    qty: running.reduce((s, r) => s + r.summary.qty, 0),
    produced: running.reduce((s, r) => s + r.summary.produced, 0),
    shipped: running.reduce((s, r) => s + r.summary.shipped, 0),
    deadlines,
    now,
  };
}

export async function lowStock() {
  return (await getMaterialStocks(true)).filter((m) => m.status !== "AMAN");
}

/** Produk terlaris (qty) dari proyek-proyek yang diberikan. */
export function topProducts(projects: Awaited<ReturnType<typeof getProjects>>, limit = 5) {
  const map = new Map<string, number>();
  for (const p of projects) for (const i of p.project.items) map.set(i.name, (map.get(i.name) ?? 0) + i.qty);
  return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, limit);
}

export function topCustomers(projects: Awaited<ReturnType<typeof getProjects>>, limit = 5) {
  const map = new Map<string, { name: string; omset: number; qty: number }>();
  for (const p of projects) {
    const c = map.get(p.project.customerId) ?? { name: p.project.customer.name, omset: 0, qty: 0 };
    c.omset += p.summary.omset;
    c.qty += p.summary.qty;
    map.set(p.project.customerId, c);
  }
  return [...map.values()].sort((a, b) => b.omset - a.omset).slice(0, limit);
}
