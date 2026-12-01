"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, useFormToast } from "@/components/form-feedback";
import type { FormState } from "@/lib/form";
import { formatRupiah } from "@/lib/format";
import { saveInvoice } from "./actions";

export type InvoiceLine = {
  projectItemId: string;
  projectId: string;
  project: string;
  label: string;
  qty: number;
  shipped: number;
  invoiced: number;
  remaining: number;
  /** Default: yang sudah dikirim tapi belum ditagih. */
  suggested: number;
  unitPrice: number;
};

export type DpInfo = { projectId: string; project: string; available: number };

export function InvoiceForm({
  customerId,
  today,
  lines,
  dps,
}: {
  customerId: string;
  today: string;
  lines: InvoiceLine[];
  dps: DpInfo[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveInvoice, {});
  useFormToast(state);
  const [qty, setQty] = useState<Record<string, string>>(
    Object.fromEntries(lines.map((l) => [l.projectItemId, l.suggested ? String(l.suggested) : ""])),
  );
  const [price, setPrice] = useState<Record<string, string>>(Object.fromEntries(lines.map((l) => [l.projectItemId, String(l.unitPrice)])));
  const [dpUse, setDpUse] = useState<Record<string, string>>(Object.fromEntries(dps.map((d) => [d.projectId, String(d.available)])));
  const [cashback, setCashback] = useState("0");

  const billedProjects = new Set(lines.filter((l) => Number(qty[l.projectItemId]) > 0).map((l) => l.projectId));
  const subtotal = lines.reduce((s, l) => s + (Number(qty[l.projectItemId]) || 0) * (Number(price[l.projectItemId]) || 0), 0);
  const dpTotal = dps.filter((d) => billedProjects.has(d.projectId)).reduce((s, d) => s + (Number(dpUse[d.projectId]) || 0), 0);
  const total = Math.max(subtotal - dpTotal - (Number(cashback) || 0), 0);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="customerId" value={customerId} />
      <input
        type="hidden"
        name="lines"
        value={JSON.stringify(
          lines.map((l) => ({ projectItemId: l.projectItemId, qty: qty[l.projectItemId] || "0", unitPrice: price[l.projectItemId] || "0" })),
        )}
      />
      <input
        type="hidden"
        name="dp"
        value={JSON.stringify(dps.filter((d) => billedProjects.has(d.projectId)).map((d) => ({ projectId: d.projectId, dpDeducted: dpUse[d.projectId] || "0" })))}
      />

      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="iv-date">Tanggal invoice *</Label>
            <Input id="iv-date" name="date" type="date" defaultValue={state.values?.date ?? today} required />
            <FieldError state={state} name="date" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="iv-due">Jatuh tempo</Label>
            <Input id="iv-due" name="dueDate" type="date" defaultValue={state.values?.dueDate ?? ""} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="iv-cashback">Cashback (Rp)</Label>
            <Input id="iv-cashback" name="cashback" type="number" min={0} value={cashback} onChange={(e) => setCashback(e.target.value)} />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label htmlFor="iv-notes">Catatan</Label>
            <Input id="iv-notes" name="notes" defaultValue={state.values?.notes ?? ""} />
          </div>
        </CardContent>
      </Card>

      <Card className="gap-0 py-0">
        <CardHeader className="py-4">
          <CardTitle className="text-base">Item yang ditagih</CardTitle>
          <CardDescription>Qty awal = sudah dikirim tapi belum ditagih. Boleh diubah sampai sisa yang belum ditagih.</CardDescription>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-y text-left text-xs text-muted-foreground">
                <th className="p-3 font-medium">Proyek</th>
                <th className="p-3 font-medium">Item</th>
                <th className="p-3 text-right font-medium">Order</th>
                <th className="p-3 text-right font-medium">Dikirim</th>
                <th className="p-3 text-right font-medium">Sudah ditagih</th>
                <th className="p-3 font-medium">Qty tagih</th>
                <th className="p-3 font-medium">Harga/pcs</th>
                <th className="p-3 text-right font-medium">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {lines.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    Semua item pelanggan ini sudah ditagih.
                  </td>
                </tr>
              )}
              {lines.map((l) => (
                <tr key={l.projectItemId} className="border-b last:border-0">
                  <td className="p-3 font-mono text-xs">{l.project}</td>
                  <td className="p-3">{l.label}</td>
                  <td className="p-3 text-right tabular-nums">{l.qty}</td>
                  <td className="p-3 text-right tabular-nums">{l.shipped}</td>
                  <td className="p-3 text-right tabular-nums">{l.invoiced}</td>
                  <td className="p-3">
                    <Input
                      aria-label={`Qty tagih ${l.project} ${l.label}`}
                      className="w-24"
                      type="number"
                      min={0}
                      max={l.remaining}
                      value={qty[l.projectItemId]}
                      onChange={(e) => setQty((q) => ({ ...q, [l.projectItemId]: e.target.value }))}
                    />
                  </td>
                  <td className="p-3">
                    <Input
                      aria-label={`Harga ${l.project} ${l.label}`}
                      className="w-28"
                      type="number"
                      min={0}
                      value={price[l.projectItemId]}
                      onChange={(e) => setPrice((p) => ({ ...p, [l.projectItemId]: e.target.value }))}
                    />
                  </td>
                  <td className="p-3 text-right tabular-nums">
                    {formatRupiah((Number(qty[l.projectItemId]) || 0) * (Number(price[l.projectItemId]) || 0))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {dps.some((d) => billedProjects.has(d.projectId) && d.available > 0) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Potongan DP</CardTitle>
            <CardDescription>DP tiap proyek hanya dipotong sekali. Isi 0 bila DP akan dipotong di invoice lain.</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {dps
              .filter((d) => billedProjects.has(d.projectId) && d.available > 0)
              .map((d) => (
                <div key={d.projectId} className="space-y-1.5">
                  <Label htmlFor={`dp-${d.projectId}`}>
                    {d.project} <span className="text-muted-foreground">(tersedia {formatRupiah(d.available)})</span>
                  </Label>
                  <Input
                    id={`dp-${d.projectId}`}
                    type="number"
                    min={0}
                    max={d.available}
                    value={dpUse[d.projectId]}
                    onChange={(e) => setDpUse((x) => ({ ...x, [d.projectId]: e.target.value }))}
                  />
                </div>
              ))}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="ml-auto grid w-full max-w-sm gap-1 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <span className="tabular-nums">{formatRupiah(subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>DP</span>
            <span className="tabular-nums">− {formatRupiah(dpTotal)}</span>
          </div>
          <div className="flex justify-between">
            <span>Cashback</span>
            <span className="tabular-nums">− {formatRupiah(Number(cashback) || 0)}</span>
          </div>
          <div className="mt-1 flex justify-between border-t pt-2 text-base font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{formatRupiah(total)}</span>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending || subtotal === 0}>
          {pending ? "Menyimpan…" : "Buat draft invoice"}
        </Button>
      </div>
    </form>
  );
}
