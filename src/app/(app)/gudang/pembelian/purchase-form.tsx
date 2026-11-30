"use client";

import { useActionState, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, useFormToast } from "@/components/form-feedback";
import { NativeSelect, type Option } from "@/components/fields";
import type { FormState } from "@/lib/form";
import { formatRupiah } from "@/lib/format";
import { savePurchase } from "../actions";

type MaterialOption = Option & { unit: string; price: number };
type Row = { key: string; materialId: string; qty: string; unitPrice: string };

const newRow = (): Row => ({ key: Math.random().toString(36).slice(2), materialId: "", qty: "", unitPrice: "" });

export function PurchaseForm({
  today,
  suppliers,
  materials,
}: {
  today: string;
  suppliers: Option[];
  materials: MaterialOption[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePurchase, {});
  const [rows, setRows] = useState<Row[]>([newRow()]);
  useFormToast(state);
  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const total = rows.reduce((s, r) => s + Math.round((Number(r.qty) || 0) * (Number(r.unitPrice) || 0)), 0);

  return (
    <form action={action} className="space-y-6">
      <input type="hidden" name="items" value={JSON.stringify(rows.map(({ key: _k, ...r }) => r))} />
      <Card>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="pb-date">Tanggal *</Label>
            <Input id="pb-date" name="date" type="date" defaultValue={state.values?.date ?? today} required />
            <FieldError state={state} name="date" />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="pb-supplier">Supplier *</Label>
            <NativeSelect id="pb-supplier" name="supplierId" defaultValue={state.values?.supplierId ?? ""} options={suppliers} emptyOption="Pilih supplier…" required />
            <FieldError state={state} name="supplierId" />
          </div>
          <div className="space-y-1.5 sm:col-span-3">
            <Label htmlFor="pb-notes">Catatan</Label>
            <Input id="pb-notes" name="notes" defaultValue={state.values?.notes ?? ""} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Barang</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {rows.map((r, idx) => {
            const m = materials.find((x) => x.value === r.materialId);
            return (
              <div key={r.key} className="grid grid-cols-2 items-center gap-2 sm:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                <NativeSelect
                  aria-label={`Bahan baris ${idx + 1}`}
                  className="col-span-2 sm:col-span-1"
                  value={r.materialId}
                  options={materials}
                  emptyOption="Pilih bahan…"
                  onChange={(e) => {
                    const mm = materials.find((x) => x.value === e.target.value);
                    update(r.key, { materialId: e.target.value, unitPrice: r.unitPrice || (mm?.price ? String(mm.price) : "") });
                  }}
                />
                <Input aria-label={`Jumlah baris ${idx + 1}`} type="number" step="any" min={0} placeholder={m ? `Jumlah (${m.unit})` : "Jumlah"} value={r.qty} onChange={(e) => update(r.key, { qty: e.target.value })} />
                <Input aria-label={`Harga baris ${idx + 1}`} type="number" min={0} placeholder="Harga satuan" value={r.unitPrice} onChange={(e) => update(r.key, { unitPrice: e.target.value })} />
                <div className="text-right text-sm tabular-nums">{formatRupiah(Math.round((Number(r.qty) || 0) * (Number(r.unitPrice) || 0)))}</div>
                <Button type="button" variant="ghost" size="icon" aria-label={`Hapus baris ${idx + 1}`} disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((x) => x.key !== r.key))}>
                  <Trash2 className="size-4" />
                </Button>
              </div>
            );
          })}
          <div className="flex items-center justify-between pt-2">
            <Button type="button" variant="outline" onClick={() => setRows((rs) => [...rs, newRow()])}>
              <Plus className="size-4" /> Tambah barang
            </Button>
            <div className="text-sm">
              Total <span className="font-semibold tabular-nums">{formatRupiah(total)}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan pembelian"}
        </Button>
      </div>
    </form>
  );
}
