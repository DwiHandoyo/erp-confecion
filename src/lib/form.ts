import { z } from "zod";

/** Hasil server action untuk form: dipakai bersama useActionState. */
export type FormState = {
  ok?: boolean;
  /** Berubah di setiap submit, supaya notifikasi muncul lagi walau pesannya sama. */
  at?: number;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
};

export function formValues(formData: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("$") && typeof value === "string") values[key] = value;
  }
  return values;
}

export function invalid(error: z.ZodError, values: Record<string, string>): FormState {
  return {
    ok: false,
    at: Date.now(),
    error: "Periksa kembali isian yang ditandai.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
    values,
  };
}

export function fieldError(name: string, message: string, values: Record<string, string>): FormState {
  return {
    ok: false,
    at: Date.now(),
    error: "Periksa kembali isian yang ditandai.",
    fieldErrors: { [name]: [message] },
    values,
  };
}

export const success = (message: string): FormState => ({ ok: true, at: Date.now(), message });
export const failure = (error: string, values?: Record<string, string>): FormState => ({
  ok: false,
  at: Date.now(),
  error,
  values,
});

/** Teks opsional: kosong atau tidak terkirim (field tidak ditampilkan) disimpan sebagai null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .optional()
    .transform((v) => (v ? v : null));

export const requiredText = (max: number) =>
  z.string().trim().min(1, "Wajib diisi").max(max, `Maksimal ${max} karakter`);

/** Rupiah / qty bulat ≥ 0. Kosong = 0. */
export const money = (max = 2_000_000_000) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.replace(/[.\s]/g, "").replace(",", ".") : v),
    z.coerce
      .number({ message: "Harus berupa angka" })
      .int("Harus bilangan bulat")
      .min(0, "Tidak boleh negatif")
      .max(max, "Terlalu besar"),
  );

/** Angka bulat opsional: kosong = null. */
export const optionalInt = (max = 2_000_000_000) =>
  z.preprocess(
    (v) => {
      const s = typeof v === "string" ? v.replace(/[.\s]/g, "") : v;
      return s === "" || s == null ? null : s;
    },
    z.coerce.number({ message: "Harus berupa angka" }).int("Harus bilangan bulat").min(0).max(max).nullable(),
  );

/** Qty bahan (boleh desimal, pakai titik atau koma). */
export const decimal = (min = 0) =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim().replace(",", ".") : v),
    z.coerce.number({ message: "Harus berupa angka" }).min(min, `Minimal ${min}`).max(1e9),
  );

export const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal wajib diisi");
export const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v), "Format tanggal salah")
  .transform((v) => (v === "" ? null : v));

export const isUniqueViolation = (e: unknown) =>
  typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002";
