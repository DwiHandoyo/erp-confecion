"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintToolbar({ hint }: { hint?: string }) {
  return (
    <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2">
      <p className="text-sm text-neutral-600">
        {hint ?? "Pilih “Simpan sebagai PDF” di dialog cetak untuk mengunduh file PDF."}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" onClick={() => window.close()}>
          Tutup
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="size-4" /> Cetak / Simpan PDF
        </Button>
      </div>
    </div>
  );
}
