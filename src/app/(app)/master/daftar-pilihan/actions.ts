"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import {
  type FormState,
  failure,
  fieldError,
  formValues,
  invalid,
  isUniqueViolation,
  requiredText,
  success,
} from "@/lib/form";
import { LOOKUP_GROUPS } from "@/lib/lookups";

const groupKeys = LOOKUP_GROUPS.map((g) => g.key) as [string, ...string[]];
const PATH = "/master/daftar-pilihan";

const addSchema = z.object({ group: z.enum(groupKeys), value: requiredText(60) });

export async function addLookup(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = addSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const last = await db.lookup.aggregate({ where: { group: parsed.data.group }, _max: { sortOrder: true } });
  try {
    await db.lookup.create({ data: { ...parsed.data, sortOrder: (last._max.sortOrder ?? 0) + 10 } });
  } catch (e) {
    if (isUniqueViolation(e)) return fieldError("value", "Sudah ada di daftar", values);
    throw e;
  }
  revalidatePath(PATH);
  return success(`"${parsed.data.value}" ditambahkan.`);
}

const updateSchema = z.object({
  id: z.string().min(1),
  value: requiredText(60),
  sortOrder: z.coerce.number().int().min(0).max(100000),
});

export async function updateLookup(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = updateSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, ...data } = parsed.data;

  try {
    await db.lookup.update({ where: { id }, data });
  } catch (e) {
    if (isUniqueViolation(e)) return fieldError("value", "Sudah ada di daftar", values);
    throw e;
  }
  revalidatePath(PATH);
  return success("Pilihan diperbarui.");
}

/** Tidak ada hapus: pilihan mungkin sudah dipakai data lain, jadi cukup dinonaktifkan. */
export async function toggleLookup(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const item = await db.lookup.findUnique({ where: { id } });
  if (!item) return failure("Pilihan tidak ditemukan.");
  await db.lookup.update({ where: { id }, data: { active: !item.active } });
  revalidatePath(PATH);
  return success(item.active ? `"${item.value}" dinonaktifkan.` : `"${item.value}" diaktifkan lagi.`);
}
