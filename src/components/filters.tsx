"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { NativeSelect, type Option } from "@/components/fields";
import { BULAN } from "@/lib/dates";

/** Ubah satu/lebih query param di URL dan muat ulang halaman server. */
function useSetParams() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (changes: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(changes)) {
      if (v) next.set(k, v);
      else next.delete(k);
    }
    router.push(`${pathname}?${next.toString()}`);
  };
}

export function MonthFilter({ month, year }: { month: number; year: number }) {
  const setParams = useSetParams();
  const years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - 4 + i);
  return (
    <div className="flex gap-2">
      <NativeSelect
        aria-label="Bulan"
        className="w-36"
        value={String(month)}
        onChange={(e) => setParams({ bulan: e.target.value, tahun: String(year) })}
        options={BULAN.map((b, i) => ({ value: String(i + 1), label: b }))}
      />
      <NativeSelect
        aria-label="Tahun"
        className="w-24"
        value={String(year)}
        onChange={(e) => setParams({ bulan: String(month), tahun: e.target.value })}
        options={years.map((y) => ({ value: String(y), label: String(y) }))}
      />
    </div>
  );
}

export function SelectFilter({
  param,
  value,
  options,
  emptyOption,
  label,
  className = "w-48",
}: {
  param: string;
  value: string;
  options: Option[];
  emptyOption: string;
  label: string;
  className?: string;
}) {
  const setParams = useSetParams();
  return (
    <NativeSelect
      aria-label={label}
      className={className}
      value={value}
      onChange={(e) => setParams({ [param]: e.target.value })}
      options={options}
      emptyOption={emptyOption}
    />
  );
}

export function DateFilter({ param, value, label }: { param: string; value: string; label: string }) {
  const setParams = useSetParams();
  return (
    <input
      type="date"
      aria-label={label}
      value={value}
      onChange={(e) => setParams({ [param]: e.target.value })}
      className="h-9 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
    />
  );
}
