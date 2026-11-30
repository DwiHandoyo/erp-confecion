"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FieldError } from "@/components/form-feedback";
import type { FormState } from "@/lib/form";
import { cn } from "@/lib/utils";

export type Option = { value: string; label: string };

export type FieldDef = {
  name: string;
  label: string;
  type?: "text" | "email" | "number" | "date" | "textarea" | "select" | "money";
  options?: Option[];
  required?: boolean;
  placeholder?: string;
  help?: string;
  /** Lebar penuh pada grid 2 kolom. */
  wide?: boolean;
  /** Tampilkan pilihan kosong pada select. */
  emptyOption?: string;
  step?: string;
  min?: number;
};

export const selectClass =
  "h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50";

export function NativeSelect({
  options,
  emptyOption,
  className,
  ...props
}: React.ComponentProps<"select"> & { options: Option[]; emptyOption?: string }) {
  return (
    <select className={cn(selectClass, className)} {...props}>
      {emptyOption !== undefined && <option value="">{emptyOption}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function FormField({
  field,
  state,
  defaultValue,
}: {
  field: FieldDef;
  state: FormState;
  defaultValue?: string;
}) {
  const id = `f-${field.name}`;
  const value = state.values?.[field.name] ?? defaultValue ?? "";
  const common = { id, name: field.name, required: field.required, placeholder: field.placeholder };

  let control: React.ReactNode;
  switch (field.type) {
    case "textarea":
      control = <Textarea {...common} defaultValue={value} rows={3} />;
      break;
    case "select":
      control = (
        <NativeSelect {...common} defaultValue={value} options={field.options ?? []} emptyOption={field.emptyOption} />
      );
      break;
    case "money":
      control = <Input {...common} defaultValue={value} inputMode="numeric" type="number" min={0} step={1} />;
      break;
    case "number":
      control = (
        <Input {...common} defaultValue={value} type="number" inputMode="decimal" step={field.step ?? "any"} min={field.min} />
      );
      break;
    default:
      control = <Input {...common} defaultValue={value} type={field.type ?? "text"} />;
  }

  return (
    <div className={cn("space-y-1.5", field.wide && "sm:col-span-2")}>
      <Label htmlFor={id}>
        {field.label}
        {field.required && <span className="text-destructive">*</span>}
      </Label>
      {control}
      {field.help && <p className="text-xs text-muted-foreground">{field.help}</p>}
      <FieldError state={state} name={field.name} />
    </div>
  );
}
