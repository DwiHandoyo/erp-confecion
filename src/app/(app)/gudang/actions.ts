"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { codes } from "@/lib/codes";
import { db } from "@/lib/db";
import { requireRole, requireUser } from "@/lib/dal";
import { parseDate } from "@/lib/dates";
import {
  type FormState,
  dateString,
  decimal,
  failure,
  formValues,
  invalid,
  money,
  optionalText,
  requiredText,
  success,
} from "@/lib/form";
import { getMaterialStock, roundQty } from "@/lib/stock";

// ── Bahan baku ──

const materialSchema = z.object({
  id: z.string().optional(),
  name: requiredText(100),
  category: optionalText(60),
  unit: requiredText(20),
  openingStock: decimal(0),
  minStock: decimal(0),
  lastPrice: money(),
  notes: optionalText(500),
});

export async function saveMaterial(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = materialSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, ...data } = parsed.data;
  if (id) await db.material.update({ where: { id }, data });
  else await db.$transaction(async (tx) => tx.material.create({ data: { ...data, code: await codes.material(tx) } }));
  revalidatePath("/gudang/stok");
  return success(id ? "Bahan diperbarui." : "Bahan ditambahkan.");
}

export async function toggleMaterial(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const m = await db.material.findUnique({ where: { id } });
  if (!m) return failure("Bahan tidak ditemukan.");
  await db.material.update({ where: { id }, data: { active: !m.active } });
  revalidatePath("/gudang/stok");
  return success(m.active ? "Bahan dinonaktifkan." : "Bahan diaktifkan.");
}

// ── Stok opname: catat stok fisik, selisihnya jadi penyesuaian ──

const opnameSchema = z.object({
  materialId: z.string().min(1, "Pilih bahan"),
  date: dateString,
  physical: decimal(0),
  notes: optionalText(200),
});

export async function stockOpname(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const values = formValues(formData);
  const parsed = opnameSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const current = await getMaterialStock(parsed.data.materialId);
  const diff = roundQty(parsed.data.physical - current);
  if (diff === 0) return success("Stok fisik sama dengan catatan, tidak ada penyesuaian.");
  await db.stockMove.create({
    data: {
      materialId: parsed.data.materialId,
      date: parseDate(parsed.data.date),
      type: "ADJUST",
      qty: diff,
      notes: parsed.data.notes ?? `Stok opname (tercatat ${current}, fisik ${parsed.data.physical})`,
    },
  });
  revalidatePath("/gudang/stok");
  revalidatePath(`/gudang/stok/${parsed.data.materialId}`);
  return success(`Stok disesuaikan ${diff > 0 ? "+" : ""}${diff}.`);
}

export async function deleteAdjustment(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const move = await db.stockMove.findUnique({ where: { id } });
  if (!move || move.type !== "ADJUST") return failure("Hanya penyesuaian stok yang bisa dihapus dari sini.");
  await db.stockMove.delete({ where: { id } });
  revalidatePath(`/gudang/stok/${move.materialId}`);
  revalidatePath("/gudang/stok");
  return success("Penyesuaian dihapus.");
}

// ── Pembelian bahan ──

const purchaseSchema = z.object({
  date: dateString,
  supplierId: z.string().min(1, "Pilih supplier"),
  notes: optionalText(500),
});

const purchaseItemSchema = z.object({
  materialId: z.string().min(1, "Pilih bahan"),
  qty: decimal(0.001),
  unitPrice: money(),
});

export async function savePurchase(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = purchaseSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  let raw: unknown;
  try {
    raw = JSON.parse(values.items ?? "[]");
  } catch {
    return failure("Data barang tidak valid.", values);
  }
  const items = z.array(purchaseItemSchema).min(1, "Tambahkan minimal satu barang.").safeParse(raw);
  if (!items.success) {
    const issue = items.error.issues[0];
    const row = typeof issue.path[0] === "number" ? `Baris ${issue.path[0] + 1}: ` : "";
    return failure(`${row}${issue.message}`, values);
  }

  const date = parseDate(parsed.data.date);
  const purchase = await db.$transaction(async (tx) => {
    const p = await tx.purchase.create({
      data: { ...parsed.data, date, code: await codes.purchase(tx, date) },
    });
    for (const it of items.data) {
      const item = await tx.purchaseItem.create({
        data: { ...it, purchaseId: p.id, total: Math.round(it.qty * it.unitPrice) },
      });
      // Pembelian otomatis menambah stok dan memperbarui harga beli terakhir.
      await tx.stockMove.create({
        data: { materialId: it.materialId, date, type: "IN", qty: it.qty, unitPrice: it.unitPrice, purchaseItemId: item.id, notes: p.code },
      });
      await tx.material.update({ where: { id: it.materialId }, data: { lastPrice: it.unitPrice } });
    }
    return p;
  });
  revalidatePath("/gudang/pembelian");
  revalidatePath("/gudang/stok");
  redirect(`/gudang/pembelian/${purchase.id}`);
}

export async function deletePurchase(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const p = await db.purchase.delete({ where: { id } });
  revalidatePath("/gudang/pembelian");
  revalidatePath("/gudang/stok");
  return success(`Pembelian ${p.code} dihapus beserta stok masuknya.`);
}
