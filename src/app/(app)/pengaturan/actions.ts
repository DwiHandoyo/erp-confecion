"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { parseDate } from "@/lib/dates";
import { type FormState, dateString, formValues, invalid, money, optionalText, requiredText, success } from "@/lib/form";
import { LOGO_MAX_CHARS, LOGO_PATTERN } from "@/lib/logo";

const day = z.coerce.number().int().min(0).max(6);

const schema = z.object({
  companyName: requiredText(100),
  address: optionalText(200),
  district: optionalText(100),
  phone: optionalText(50),
  email: optionalText(100),
  ownerName: optionalText(100),
  bankName: optionalText(100),
  bankAccountName: optionalText(100),
  bankAccountNumber: optionalText(50),
  invoiceTerms: optionalText(3000),
  openingCashBalance: money(),
  openingCashDate: dateString,
  payrollWeekStart: day,
  payrollPayDay: day,
  logo: z
    .string()
    .max(LOGO_MAX_CHARS, "Logo terlalu besar")
    .refine((v) => v === "" || LOGO_PATTERN.test(v), "Format logo harus PNG, JPG, atau WEBP")
    .transform((v) => (v === "" ? null : v)),
});

export async function saveSettings(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireRole("OWNER", "ADMIN");
  const values = formValues(formData);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const data = { ...parsed.data, openingCashDate: parseDate(parsed.data.openingCashDate) };
  await db.setting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  revalidatePath("/", "layout");
  return success("Pengaturan disimpan.");
}
