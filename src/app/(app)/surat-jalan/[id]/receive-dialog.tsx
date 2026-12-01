"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, useFormToast } from "@/components/form-feedback";
import type { FormState } from "@/lib/form";
import { confirmReceived } from "../actions";

type Line = { id: string; label: string; qty: number; receivedQty: number | null; rejectQty: number; photoUrl: string | null };

function ReceiveForm({ deliveryId, today, lines, onDone }: { deliveryId: string; today: string; lines: Line[]; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(confirmReceived, {});
  useFormToast(state, onDone);
  const [rows, setRows] = useState(
    lines.map((l) => ({ id: l.id, receivedQty: String(l.receivedQty ?? l.qty), rejectQty: String(l.rejectQty), photoUrl: l.photoUrl ?? "" })),
  );
  const update = (id: string, patch: Partial<(typeof rows)[number]>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="deliveryId" value={deliveryId} />
      <input type="hidden" name="lines" value={JSON.stringify(rows)} />
      <div className="space-y-1.5">
        <Label htmlFor="rc-date">Tanggal barang diterima *</Label>
        <Input id="rc-date" name="receivedDate" type="date" defaultValue={today} required className="w-48" />
        <FieldError state={state} name="receivedDate" />
      </div>
      <div className="space-y-3">
        {lines.map((l, i) => (
          <div key={l.id} className="rounded-md border p-3">
            <div className="mb-2 text-sm font-medium">
              {l.label} <span className="text-muted-foreground">· dikirim {l.qty}</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_2fr]">
              <Input aria-label={`Diterima ${l.label}`} type="number" min={0} max={l.qty} value={rows[i].receivedQty} onChange={(e) => update(l.id, { receivedQty: e.target.value })} placeholder="Diterima" />
              <Input aria-label={`Reject ${l.label}`} type="number" min={0} value={rows[i].rejectQty} onChange={(e) => update(l.id, { rejectQty: e.target.value })} placeholder="Reject" />
              <Input aria-label={`Link foto ${l.label}`} value={rows[i].photoUrl} onChange={(e) => update(l.id, { photoUrl: e.target.value })} placeholder="Link foto (Drive/WA), opsional" />
            </div>
          </div>
        ))}
      </div>
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan penerimaan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function ReceiveDialog({ deliveryId, today, lines, received }: { deliveryId: string; today: string; lines: Line[]; received: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant={received ? "outline" : "default"}>{received ? "Ubah penerimaan" : "Konfirmasi diterima"}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Penerimaan barang</DialogTitle>
          <DialogDescription>Isi qty yang benar-benar diterima klien dan jumlah reject.</DialogDescription>
        </DialogHeader>
        {open && (
          <div className="max-h-[65dvh] overflow-y-auto px-1">
            <ReceiveForm deliveryId={deliveryId} today={today} lines={lines} onDone={() => setOpen(false)} />
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
