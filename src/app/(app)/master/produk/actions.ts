"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { codes } from "@/lib/codes";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import {
  type FormState,
  failure,
  formValues,
  invalid,
  optionalInt,
  optionalText,
  requiredText,
  success,
} from "@/lib/form";

const schema = z.object({
  id: z.string().optional(),
  name: requiredText(120),
  type: optionalText(60),
  mainFabric: optionalText(60),
  costPrice: optionalInt(),
  sellPrice: optionalInt(),
  service: z.enum(["CMT", "FOB"]),
  notes: optionalText(1000),
});

export async function saveProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, ...data } = parsed.data;

  if (id) await db.product.update({ where: { id }, data });
  else await db.$transaction(async (tx) => tx.product.create({ data: { ...data, code: await codes.product(tx) } }));

  revalidatePath("/master/produk");
  return success(id ? "Produk diperbarui." : "Produk ditambahkan.");
}

export async function toggleProduct(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const p = await db.product.findUnique({ where: { id } });
  if (!p) return failure("Produk tidak ditemukan.");
  await db.product.update({ where: { id }, data: { active: !p.active } });
  revalidatePath("/master/produk");
  return success(p.active ? "Produk dinonaktifkan." : "Produk diaktifkan.");
}
