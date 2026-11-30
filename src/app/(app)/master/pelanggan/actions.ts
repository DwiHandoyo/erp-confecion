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
  pic: optionalText(100),
  phone: optionalText(50),
  email: optionalText(100),
  address: optionalText(300),
  notes: optionalText(1000),
});

export async function saveCustomer(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, ...data } = parsed.data;

  if (id) await db.customer.update({ where: { id }, data });
  else await db.$transaction(async (tx) => tx.customer.create({ data: { ...data, code: await codes.customer(tx) } }));

  revalidatePath("/master/pelanggan");
  return success(id ? "Pelanggan diperbarui." : "Pelanggan ditambahkan.");
}

export async function toggleCustomer(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const c = await db.customer.findUnique({ where: { id } });
  if (!c) return failure("Pelanggan tidak ditemukan.");
  await db.customer.update({ where: { id }, data: { active: !c.active } });
  revalidatePath("/master/pelanggan");
  return success(c.active ? "Pelanggan dinonaktifkan." : "Pelanggan diaktifkan.");
}
