import "server-only";
import { db } from "./db";
import type { LookupGroupKey } from "./lookups";

export type Option = { value: string; label: string };

/** Nilai aktif suatu grup daftar pilihan, ditambah nilai yang sedang dipakai (agar data lama tetap tampil). */
export async function lookupOptions(group: LookupGroupKey, current?: (string | null | undefined)[]): Promise<Option[]> {
  const rows = await db.lookup.findMany({
    where: { group, active: true },
    orderBy: [{ sortOrder: "asc" }, { value: "asc" }],
    select: { value: true },
  });
  const values = rows.map((r) => r.value);
  for (const c of current ?? []) if (c && !values.includes(c)) values.push(c);
  return values.map((v) => ({ value: v, label: v }));
}

export async function customerOptions(): Promise<Option[]> {
  const rows = await db.customer.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return rows.map((c) => ({ value: c.id, label: c.name }));
}

export async function supplierOptions(): Promise<Option[]> {
  const rows = await db.supplier.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return rows.map((s) => ({ value: s.id, label: `${s.name}${s.category ? ` · ${s.category}` : ""}` }));
}

export async function employeeOptions(): Promise<Option[]> {
  const rows = await db.employee.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return rows.map((e) => ({ value: e.id, label: `${e.name}${e.position ? ` · ${e.position}` : ""}` }));
}

export async function materialOptions(): Promise<(Option & { unit: string; price: number })[]> {
  const rows = await db.material.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return rows.map((m) => ({ value: m.id, label: `${m.name} (${m.unit})`, unit: m.unit, price: m.lastPrice }));
}

export async function productOptions(): Promise<(Option & { price: number | null; fabric: string | null })[]> {
  const rows = await db.product.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return rows.map((p) => ({ value: p.id, label: p.name, price: p.sellPrice, fabric: p.mainFabric }));
}
