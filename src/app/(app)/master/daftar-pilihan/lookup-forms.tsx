"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, useFormToast } from "@/components/form-feedback";
import type { FormState } from "@/lib/form";
import { addLookup, toggleLookup, updateLookup } from "./actions";

export function AddLookupForm({ group, label }: { group: string; label: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addLookup, {});
  const inputRef = useRef<HTMLInputElement>(null);
  useFormToast(state, () => inputRef.current?.focus());

  return (
    <form action={action} className="flex flex-wrap items-start gap-2">
      <input type="hidden" name="group" value={group} />
      <div className="min-w-0 flex-1 space-y-1">
        <Input
          ref={inputRef}
          name="value"
          placeholder={`Tambah ${label.toLowerCase()}…`}
          aria-label={`Tambah ${label}`}
          defaultValue={state.ok ? "" : state.values?.value}
          key={state.at}
          required
        />
        <FieldError state={state} name="value" />
      </div>
      <Button type="submit" disabled={pending}>
        Tambah
      </Button>
    </form>
  );
}

type Item = { id: string; value: string; sortOrder: number };

function EditForm({ item, onDone }: { item: Item; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateLookup, {});
  useFormToast(state, onDone);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="id" value={item.id} />
      <div className="space-y-1.5">
        <Label htmlFor="value">Nama</Label>
        <Input id="value" name="value" defaultValue={state.values?.value ?? item.value} required />
        <FieldError state={state} name="value" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="sortOrder">Urutan (kecil tampil lebih dulu)</Label>
        <Input
          id="sortOrder"
          name="sortOrder"
          type="number"
          min={0}
          defaultValue={state.values?.sortOrder ?? item.sortOrder}
        />
        <FieldError state={state} name="sortOrder" />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function EditLookupDialog({ item }: { item: Item }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm">
          Ubah
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ubah pilihan</DialogTitle>
        </DialogHeader>
        {open && <EditForm item={item} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

export function ToggleLookupButton({ id, active }: { id: string; active: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const result = await toggleLookup(id);
          if (result.ok) toast.success(result.message);
          else toast.error(result.error);
        })
      }
    >
      {active ? "Nonaktifkan" : "Aktifkan"}
    </Button>
  );
}
