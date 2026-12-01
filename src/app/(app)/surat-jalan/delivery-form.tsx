"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, useFormToast } from "@/components/form-feedback";
import type { FormState } from "@/lib/form";
import { saveDelivery } from "./actions";

export type DeliveryLine = {
  projectItemId: string;
  project: string;
  label: string;
  qty: number;
  produced: number;
  shipped: number;
  remaining: number;
};

export function DeliveryForm({ customerId, today, lines }: { customerId: string; today: string; lines: DeliveryLine[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveDelivery, {});
  const [qty, setQty] = useState<Record<string, string>>({});
  useFormToast(state);
  const total = Object.values(qty).reduce((s, v) => s + (Number(v) || 0), 0);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="customerId" value={customerId} />
      <input
        type="hidden"
        name="lines"
        value={JSON.stringify(lines.map((l) => ({ projectItemId: l.projectItemId, qty: qty[l.projectItemId] || "0" })))}
      />
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="sj-date">Tanggal kirim *</Label>
            <Input id="sj-date" name="date" type="date" defaultValue={state.values?.date ?? today} required />
            <FieldError state={state} name="date" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sj-driver">Driver</Label>
            <Input id="sj-driver" name="driver" defaultValue={state.values?.driver ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sj-notes">Keterangan</Label>
            <Input id="sj-notes" name="notes" defaultValue={state.values?.notes ?? ""} />
          </div>
        </CardContent>
      </Card>

      <Card className="py-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-xs text-muted-foreground">
                <th className="p-3 font-medium">Proyek</th>
                <th className="p-3 font-medium">Item</th>
                <th className="p-3 text-right font-medium">Order</th>
                <th className="p-3 text-right font-medium">Diproduksi</th>
                <th className="p-3 text-right font-medium">Sudah dikirim</th>
                <th className="p-3 text-right font-medium">Sisa</th>
                <th className="p-3 font-medium">Qty kirim</th>
              </tr>
            </thead>
            <tbody>
              {lines.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    Semua item pelanggan ini sudah terkirim.
                  </td>
                </tr>
              )}
              {lines.map((l) => (
                <tr key={l.projectItemId} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{l.project}</td>
                  <td className="p-3">{l.label}</td>
                  <td className="p-3 text-right tabular-nums">{l.qty}</td>
                  <td className="p-3 text-right tabular-nums">{l.produced}</td>
                  <td className="p-3 text-right tabular-nums">{l.shipped}</td>
                  <td className="p-3 text-right tabular-nums">{l.remaining}</td>
                  <td className="p-3">
                    <div className="flex gap-1">
                      <Input
                        aria-label={`Qty kirim ${l.project} ${l.label}`}
                        className="w-24"
                        type="number"
                        min={0}
                        max={l.remaining}
                        value={qty[l.projectItemId] ?? ""}
                        onChange={(e) => setQty((q) => ({ ...q, [l.projectItemId]: e.target.value }))}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setQty((q) => ({ ...q, [l.projectItemId]: String(l.remaining) }))}
                      >
                        Semua
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex items-center justify-end gap-4">
        <span className="text-sm">
          Total kirim <b className="tabular-nums">{total}</b> pcs
        </span>
        <Button type="submit" disabled={pending || total === 0}>
          {pending ? "Menyimpan…" : "Buat surat jalan"}
        </Button>
      </div>
    </form>
  );
}
