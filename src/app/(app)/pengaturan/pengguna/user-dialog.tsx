"use client";

import { useActionState, useState } from "react";
import type { Role } from "@prisma/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldError, useFormToast } from "@/components/form-feedback";
import type { FormState } from "@/lib/form";
import { ROLE_LABEL } from "@/lib/format";
import { saveUser } from "./actions";

type UserRow = { id: string; name: string; email: string; role: Role; active: boolean };

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs disabled:opacity-50";

function UserForm({ user, isSelf, onDone }: { user?: UserRow; isSelf?: boolean; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveUser, {});
  useFormToast(state, onDone);
  const v = (name: string, fallback: string) => state.values?.[name] ?? fallback;

  return (
    <form action={action} className="space-y-4">
      {user && <input type="hidden" name="id" value={user.id} />}
      <div className="space-y-1.5">
        <Label htmlFor="name">Nama</Label>
        <Input id="name" name="name" defaultValue={v("name", user?.name ?? "")} required />
        <FieldError state={state} name="name" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" defaultValue={v("email", user?.email ?? "")} required />
        <FieldError state={state} name="email" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="role">Role</Label>
          {/* Select yang disabled tidak ikut terkirim, jadi nilainya dikirim lewat input tersembunyi. */}
          {isSelf && <input type="hidden" name="role" value={user!.role} />}
          <select
            id="role"
            name={isSelf ? undefined : "role"}
            defaultValue={v("role", user?.role ?? "ADMIN")}
            className={selectClass}
            disabled={isSelf}
          >
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="active">Status</Label>
          {isSelf && <input type="hidden" name="active" value="true" />}
          <select
            id="active"
            name={isSelf ? undefined : "active"}
            defaultValue={v("active", String(user?.active ?? true))}
            className={selectClass}
            disabled={isSelf}
          >
            <option value="true">Aktif</option>
            <option value="false">Nonaktif</option>
          </select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="password">{user ? "Password baru (kosongkan bila tidak diganti)" : "Password"}</Label>
        <Input id="password" name="password" type="password" autoComplete="new-password" required={!user} />
        <FieldError state={state} name="password" />
      </div>
      <DialogFooter>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : "Simpan"}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function UserDialog({ user, isSelf }: { user?: UserRow; isSelf?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {user ? (
          <Button variant="ghost" size="sm">
            Ubah
          </Button>
        ) : (
          <Button>Tambah pengguna</Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{user ? "Ubah pengguna" : "Tambah pengguna"}</DialogTitle>
          <DialogDescription>
            {isSelf ? "Role dan status akun sendiri tidak bisa diubah." : "Pengguna nonaktif tidak bisa login."}
          </DialogDescription>
        </DialogHeader>
        {/* Form dibuat ulang setiap dialog dibuka, supaya tidak membawa isian sebelumnya. */}
        {open && <UserForm user={user} isSelf={isSelf} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}
