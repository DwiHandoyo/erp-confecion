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

/** Teks opsional: string kosong disimpan sebagai null. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Maksimal ${max} karakter`)
    .transform((v) => (v === "" ? null : v));

export const requiredText = (max: number) =>
  z.string().trim().min(1, "Wajib diisi").max(max, `Maksimal ${max} karakter`);

export const isUniqueViolation = (e: unknown) =>
  typeof e === "object" && e !== null && "code" in e && (e as { code: string }).code === "P2002";
