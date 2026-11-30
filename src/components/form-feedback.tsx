"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import type { FormState } from "@/lib/form";

/** Tampilkan notifikasi setiap kali server action selesai. */
export function useFormToast(state: FormState, onSuccess?: () => void) {
  useEffect(() => {
    if (!state.at) return;
    if (state.ok) {
      if (state.message) toast.success(state.message);
      onSuccess?.();
    } else if (state.error) {
      toast.error(state.error);
    }
    // Hanya bereaksi pada submit baru (state.at).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.at]);
}

export function FieldError({ state, name }: { state: FormState; name: string }) {
  const errors = state.fieldErrors?.[name];
  if (!errors?.length) return null;
  return <p className="text-xs text-destructive">{errors[0]}</p>;
}
