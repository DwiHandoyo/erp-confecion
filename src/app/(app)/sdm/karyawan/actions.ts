"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { codes } from "@/lib/codes";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { parseDate } from "@/lib/dates";
import {
  type FormState,
  failure,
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
  position: optionalText(60),
  wageType: z.enum(["BORONGAN", "HARIAN"]),
  dailyWage: money(10_000_000),
  overtimeRate: money(10_000_000),
  joinDate: optionalDate,
  phone: optionalText(50),
  bankName: optionalText(60),
  bankAccount: optionalText(50),
  notes: optionalText(1000),
});

export async function saveEmployee(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, joinDate, ...rest } = parsed.data;
  const data = { ...rest, joinDate: joinDate ? parseDate(joinDate) : null };

  if (id) await db.employee.update({ where: { id }, data });
  else await db.$transaction(async (tx) => tx.employee.create({ data: { ...data, code: await codes.employee(tx) } }));

  revalidatePath("/sdm/karyawan");
  return success(id ? "Data karyawan diperbarui." : "Karyawan ditambahkan.");
}

export async function toggleEmployee(id: string): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const e = await db.employee.findUnique({ where: { id } });
  if (!e) return failure("Karyawan tidak ditemukan.");
  await db.employee.update({ where: { id }, data: { active: !e.active } });
  revalidatePath("/sdm/karyawan");
  return success(e.active ? "Karyawan dinonaktifkan." : "Karyawan diaktifkan.");
}
