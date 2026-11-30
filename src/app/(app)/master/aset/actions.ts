"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { parseDate } from "@/lib/dates";
import {
  type FormState,
  formValues,
  invalid,
  money,
  optionalDate,
  optionalText,
  requiredText,
  success,
} from "@/lib/form";

const schema = z.object({
  id: z.string().optional(),
  name: requiredText(100),
  brand: optionalText(60),
  quantity: money(10_000),
  price: money(),
  purchaseDate: optionalDate,
  notes: optionalText(1000),
});

export async function saveAsset(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, purchaseDate, ...rest } = parsed.data;
  const data = { ...rest, purchaseDate: purchaseDate ? parseDate(purchaseDate) : null };

  if (id) await db.asset.update({ where: { id }, data });
  else await db.asset.create({ data });

  revalidatePath("/master/aset");
  return success(id ? "Aset diperbarui." : "Aset ditambahkan.");
}

export async function deleteAsset(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  await db.asset.delete({ where: { id } });
  revalidatePath("/master/aset");
  return success("Aset dihapus.");
}
