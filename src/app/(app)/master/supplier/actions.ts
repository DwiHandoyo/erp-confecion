"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { codes } from "@/lib/codes";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { type FormState, failure, formValues, invalid, optionalText, requiredText, success } from "@/lib/form";

const schema = z.object({
  id: z.string().optional(),
  name: requiredText(100),
  category: optionalText(60),
  pic: optionalText(100),
  phone: optionalText(50),
  address: optionalText(300),
  bankName: optionalText(60),
  bankAccount: optionalText(50),
  notes: optionalText(1000),
});

export async function saveSupplier(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, ...data } = parsed.data;

  if (id) await db.supplier.update({ where: { id }, data });
  else await db.$transaction(async (tx) => tx.supplier.create({ data: { ...data, code: await codes.supplier(tx) } }));

  revalidatePath("/master/supplier");
  return success(id ? "Supplier diperbarui." : "Supplier ditambahkan.");
}

export async function toggleSupplier(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const s = await db.supplier.findUnique({ where: { id } });
  if (!s) return failure("Supplier tidak ditemukan.");
  await db.supplier.update({ where: { id }, data: { active: !s.active } });
  revalidatePath("/master/supplier");
  return success(s.active ? "Supplier dinonaktifkan." : "Supplier diaktifkan.");
}
