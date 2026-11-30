"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, useFormToast } from "@/components/form-feedback";
import { NativeSelect, type Option } from "@/components/fields";
import type { FormState } from "@/lib/form";
import { formatRupiah } from "@/lib/format";
import { saveWorkLog } from "../actions";

export type WorkLogValues = {
  id?: string;
  date: string;
  employeeId: string;
  workType: string;
  projectItemId: string;
  qty: string;
  rejectQty: string;
  rate: string;
  notes: string;
};

type ItemOption = Option & { rate: number };

function WorkLogForm({
  initial,
  employees,
  workTypes,
  items,
  onDone,
}: {
  initial: WorkLogValues;
  employees: Option[];
  workTypes: Option[];
  items: ItemOption[];
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveWorkLog, {});
  useFormToast(state, onDone);
  const [workType, setWorkType] = useState(initial.workType);
  const [itemId, setItemId] = useState(initial.projectItemId);
  const [rate, setRate] = useState(initial.rate);
  const [qty, setQty] = useState(initial.qty);

  const item = items.find((i) => i.value === itemId);
  const usesProjectRate = workType === "Jahit" && item;

  const field = (name: string, label: string, el: React.ReactNode, wide = false) => (
    <div className={`space-y-1.5 ${wide ? "sm:col-span-2" : ""}`}>
      <Label htmlFor={`w-${name}`}>{label}</Label>
      {el}
      <FieldError state={state} name={name} />
    </div>
  );

  return (
    <form action={action} className="space-y-4">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid gap-4 sm:grid-cols-2">
        {field("date", "Tanggal *", <Input id="w-date" name="date" type="date" defaultValue={initial.date} required />)}
        {field(
          "employeeId",
          "Karyawan *",
          <NativeSelect
            id="w-employeeId"
            name="employeeId"
            defaultValue={initial.employeeId}
            options={employees}
            emptyOption="Pilih karyawan…"
            required
          />,
        )}
        {field(
          "workType",
          "Jenis pekerjaan *",
          <NativeSelect
            id="w-workType"
            name="workType"
            value={workType}
            options={workTypes}
            onChange={(e) => {
              setWorkType(e.target.value);
              if (e.target.value === "Jahit" && item) setRate(String(item.rate));
            }}
          />,
        )}
        {field(
          "qty",
          "Qty selesai (pcs) *",
          <Input id="w-qty" name="qty" type="number" min={1} value={qty} onChange={(e) => setQty(e.target.value)} required />,
        )}
        {field(
          "projectItemId",
          "Item proyek",
          <NativeSelect
            id="w-projectItemId"
            name="projectItemId"
            value={itemId}
            options={items}
            emptyOption="– tanpa proyek (mis. make up umum) –"
            onChange={(e) => {
              setItemId(e.target.value);
              const it = items.find((i) => i.value === e.target.value);
              if (it && workType === "Jahit") setRate(String(it.rate));
            }}
          />,
          true,
        )}
        {field(
          "rate",
          "Tarif per pcs (Rp) *",
          <Input id="w-rate" name="rate" type="number" min={0} value={rate} onChange={(e) => setRate(e.target.value)} required />,
        )}
        {field("rejectQty", "Qty reject", <Input id="w-rejectQty" name="rejectQty" type="number" min={0} defaultValue={initial.rejectQty} />)}
        {field("notes", "Keterangan", <Input id="w-notes" name="notes" defaultValue={initial.notes} />, true)}
      </div>
      <p className="text-sm text-muted-foreground">
        {usesProjectRate && Number(rate) !== item.rate
          ? `Tarif berbeda dari tarif proyek (${formatRupiah(item.rate)}). `
          : usesProjectRate
            ? "Tarif mengikuti tarif jahit proyek. "
            : ""}
        Total upah: <b className="text-foreground">{formatRupiah((Number(qty) || 0) * (Number(rate) || 0))}</b>
      </p>
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function WorkLogDialog({
  initial,
  trigger,
  ...props
}: {
  initial: WorkLogValues;
  trigger: "add" | "edit";
  employees: Option[];
  workTypes: Option[];
  items: ItemOption[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger === "add" ? (
          <Button>Catat hasil kerja</Button>
        ) : (
          <Button variant="ghost" size="sm">
            Ubah
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{trigger === "add" ? "Catat hasil kerja" : "Ubah laporan kerja"}</DialogTitle>
        </DialogHeader>
        {open && <WorkLogForm initial={initial} onDone={() => setOpen(false)} {...props} />}
      </DialogContent>
    </Dialog>
  );
}
