"use server";

import bcrypt from "bcryptjs";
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

const schema = z.object({
  id: z.string().optional(),
  name: requiredText(100),
  email: z.string().trim().toLowerCase().pipe(z.email("Format email tidak valid")),
  role: z.enum(["OWNER", "ADMIN", "PRODUKSI"]),
  active: z.enum(["true", "false"]).transform((v) => v === "true"),
  password: z.string(),
});

export async function saveUser(_prev: FormState, formData: FormData): Promise<FormState> {
  const me = await requireRole("OWNER");
  const values = formValues(formData);
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);
  const { id, password, ...data } = parsed.data;
  const isNew = !id;

  // Wajib untuk pengguna baru; saat mengubah, kosong berarti password tidak diganti.
  if ((isNew || password) && password.length < 8) {
    return fieldError("password", "Minimal 8 karakter", values);
  }

  if (!isNew) {
    const current = await db.user.findUnique({ where: { id } });
    if (!current) return failure("Pengguna tidak ditemukan.");

    // Cegah terkunci: diri sendiri tidak bisa diturunkan/dinonaktifkan, dan harus ada minimal satu owner aktif.
    if (id === me.id && (data.role !== "OWNER" || !data.active)) {
      return failure("Anda tidak bisa menurunkan role atau menonaktifkan akun sendiri.", values);
    }
    const losingOwner = current.role === "OWNER" && current.active && (data.role !== "OWNER" || !data.active);
    if (losingOwner) {
      const owners = await db.user.count({ where: { role: "OWNER", active: true } });
      if (owners <= 1) return failure("Harus ada minimal satu Owner aktif.", values);
    }
  }

  try {
    const passwordHash = password ? await bcrypt.hash(password, 12) : undefined;
    if (isNew) {
      await db.user.create({ data: { ...data, passwordHash: passwordHash! } });
    } else {
      await db.user.update({ where: { id }, data: { ...data, ...(passwordHash && { passwordHash }) } });
    }
  } catch (e) {
    if (isUniqueViolation(e)) return fieldError("email", "Email sudah dipakai pengguna lain", values);
    throw e;
  }

  revalidatePath("/pengaturan/pengguna");
  return success(isNew ? "Pengguna ditambahkan." : "Pengguna diperbarui.");
}
