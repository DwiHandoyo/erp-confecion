"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useFormToast } from "@/components/form-feedback";
import { NativeSelect } from "@/components/fields";
import type { FormState } from "@/lib/form";
import { saveAttendance } from "../actions";

export type AttendanceRow = {
  employeeId: string;
  name: string;
  position: string;
  days: string;
  overtimeHours: string;
  mealAllowance: string;
  notes: string;
  locked: boolean;
};

const DAY_OPTIONS = [
  { value: "1", label: "Hadir" },
  { value: "0.5", label: "½ hari" },
  { value: "0", label: "Tidak hadir" },
];

export function AttendanceForm({ date, initial }: { date: string; initial: AttendanceRow[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveAttendance, {});
  const [rows, setRows] = useState(initial);
  useFormToast(state);
  const update = (id: string, patch: Partial<AttendanceRow>) =>
    setRows((rs) => rs.map((r) => (r.employeeId === id ? { ...r, ...patch } : r)));

  return (
    <form action={action}>
      <input type="hidden" name="date" value={date} />
      <input
        type="hidden"
        name="rows"
        value={JSON.stringify(
          rows
            .filter((r) => !r.locked)
            .map((r) => ({
              employeeId: r.employeeId,
              days: r.days,
              overtimeHours: r.overtimeHours || "0",
              mealAllowance: r.mealAllowance || "0",
              notes: r.notes,
            })),
        )}
      />
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-xs text-muted-foreground">
              <th className="p-2 font-medium">Karyawan</th>
              <th className="p-2 font-medium">Kehadiran</th>
              <th className="p-2 font-medium">Lembur (jam)</th>
              <th className="p-2 font-medium">Uang makan (Rp)</th>
              <th className="p-2 font-medium">Catatan</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="py-8 text-center text-muted-foreground">
                  Belum ada karyawan harian aktif. Tambahkan di SDM › Karyawan.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.employeeId} className="border-b last:border-0">
                <td className="p-2">
                  <div className="font-medium">{r.name}</div>
                  <div className="text-xs text-muted-foreground">
                    {r.position}
                    {r.locked && " · sudah dibayar"}
                  </div>
                </td>
                <td className="p-2">
                  <NativeSelect
                    aria-label={`Kehadiran ${r.name}`}
                    className="w-32"
                    value={r.days}
                    options={DAY_OPTIONS}
                    disabled={r.locked}
                    onChange={(e) => update(r.employeeId, { days: e.target.value })}
                  />
                </td>
                <td className="p-2">
                  <Input
                    aria-label={`Lembur ${r.name}`}
                    className="w-24"
                    type="number"
                    min={0}
                    step="0.5"
                    value={r.overtimeHours}
                    disabled={r.locked}
                    onChange={(e) => update(r.employeeId, { overtimeHours: e.target.value })}
                  />
                </td>
                <td className="p-2">
                  <Input
                    aria-label={`Uang makan ${r.name}`}
                    className="w-32"
                    type="number"
                    min={0}
                    value={r.mealAllowance}
                    disabled={r.locked}
                    onChange={(e) => update(r.employeeId, { mealAllowance: e.target.value })}
                  />
                </td>
                <td className="p-2">
                  <Input
                    aria-label={`Catatan ${r.name}`}
                    value={r.notes}
                    disabled={r.locked}
                    onChange={(e) => update(r.employeeId, { notes: e.target.value })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 0 && (
        <div className="flex justify-end p-4">
          <Button type="submit" disabled={pending}>
            {pending ? "Menyimpan…" : "Simpan absensi"}
          </Button>
        </div>
      )}
    </form>
  );
}
