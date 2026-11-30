"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { NativeSelect, type Option } from "@/components/fields";
import type { FormState } from "@/lib/form";

/** Select yang langsung menyimpan lewat server action saat diganti (status, progres). */
export function InlineSelect({
  value,
  options,
  action,
  label,
  className = "h-8 w-40",
  disabled,
}: {
  value: string;
  options: Option[];
  action: (value: string) => Promise<FormState>;
  label: string;
  className?: string;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <NativeSelect
      aria-label={label}
      className={className}
      defaultValue={value}
      disabled={pending || disabled}
      options={options}
      onChange={(e) => {
        const next = e.target.value;
        startTransition(async () => {
          const r = await action(next);
          if (r.ok) toast.success(r.message);
          else toast.error(r.error);
        });
      }}
    />
  );
}
