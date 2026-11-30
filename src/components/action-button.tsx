"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { FormState } from "@/lib/form";

/** Tombol yang menjalankan server action (hapus, aktif/nonaktif, ubah status), opsional dengan konfirmasi. */
export function ActionButton({
  action,
  confirm: confirmText,
  children,
  variant = "ghost",
  size = "sm",
  redirectTo,
  disabled,
}: {
  action: () => Promise<FormState>;
  confirm?: string;
  children: React.ReactNode;
  variant?: "ghost" | "outline" | "default" | "destructive" | "secondary";
  size?: "sm" | "default";
  redirectTo?: string;
  disabled?: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      disabled={pending || disabled}
      onClick={() => {
        if (confirmText && !window.confirm(confirmText)) return;
        startTransition(async () => {
          const result = await action();
          if (result.ok) {
            if (result.message) toast.success(result.message);
            if (redirectTo) router.push(redirectTo);
          } else if (result.error) {
            toast.error(result.error);
          }
        });
      }}
    >
      {children}
    </Button>
  );
}
