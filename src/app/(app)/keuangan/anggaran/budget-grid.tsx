"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { useFormToast } from "@/components/form-feedback";
import { BULAN } from "@/lib/dates";
import type { FormState } from "@/lib/form";
import { cn } from "@/lib/utils";
import { saveBudget } from "../actions";

const short = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt` : n >= 1000 ? `${Math.round(n / 1000)} rb` : String(n);

export function BudgetGrid({
  year,
  categories,
  budget,
  actual,
}: {
  year: number;
  categories: string[];
  budget: Record<string, number[]>;
  actual: Record<string, number[]>;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveBudget, {});
  useFormToast(state);
  const [values, setValues] = useState<Record<string, string[]>>(
    Object.fromEntries(categories.map((c) => [c, (budget[c] ?? Array(12).fill(0)).map((v) => (v ? String(v) : ""))])),
  );
  const set = (c: string, m: number, v: string) =>
    setValues((x) => ({ ...x, [c]: x[c].map((old, i) => (i === m ? v : old)) }));
  const fillRow = (c: string) => setValues((x) => ({ ...x, [c]: Array(12).fill(x[c][0]) }));

  return (
    <form action={action}>
      <input type="hidden" name="year" value={year} />
      <input type="hidden" name="budget" value={JSON.stringify(values)} />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-xs">
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th className="sticky left-0 bg-card p-2 font-medium">Kategori</th>
              {BULAN.map((b) => (
                <th key={b} className="p-2 text-right font-medium">
                  {b.slice(0, 3)}
                </th>
              ))}
              <th className="p-2 text-right font-medium">Total</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => {
              const total = values[c].reduce((s, v) => s + (Number(v) || 0), 0);
              return (
                <tr key={c} className="border-b align-top last:border-0">
                  <td className="sticky left-0 bg-card p-2">
                    <div className="font-medium">{c}</div>
                    <button type="button" className="text-[10px] text-primary hover:underline" onClick={() => fillRow(c)}>
                      salin Jan → semua
                    </button>
                  </td>
                  {values[c].map((v, m) => {
                    const real = actual[c]?.[m] ?? 0;
                    const over = Number(v) > 0 && real > Number(v);
                    return (
                      <td key={m} className="p-1">
                        <input
                          aria-label={`Anggaran ${c} ${BULAN[m]}`}
                          type="number"
                          min={0}
                          className="h-7 w-full min-w-20 rounded border border-input bg-transparent px-1.5 text-right tabular-nums"
                          value={v}
                          onChange={(e) => set(c, m, e.target.value)}
                        />
                        {real > 0 && (
                          <div className={cn("mt-0.5 text-right text-[10px]", over ? "font-semibold text-destructive" : "text-muted-foreground")}>
                            {short(real)}
                          </div>
                        )}
                      </td>
                    );
                  })}
                  <td className="p-2 text-right font-medium tabular-nums">{short(total)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between gap-2 p-4">
        <p className="text-xs text-muted-foreground">Angka kecil di bawah kolom = realisasi; merah bila melebihi anggaran.</p>
        <Button type="submit" disabled={pending}>
          {pending ? "Menyimpan…" : `Simpan anggaran ${year}`}
        </Button>
      </div>
    </form>
  );
}
