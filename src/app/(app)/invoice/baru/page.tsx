import type { Metadata } from "next";
import { SelectFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { availableDp, customerItems } from "@/lib/billing";
import { requireRole } from "@/lib/dal";
import { addDays, todayInput, toInputDate, today } from "@/lib/dates";
import { customerOptions } from "@/lib/options";
import { InvoiceForm } from "../invoice-form";

export const metadata: Metadata = { title: "Invoice baru" };

export default async function NewInvoicePage({ searchParams }: PageProps<"/invoice/baru">) {
  await requireRole("OWNER", "ADMIN");
  const sp = await searchParams;
  const customerId = typeof sp.pelanggan === "string" ? sp.pelanggan : "";
  const customers = await customerOptions();
  const rows = customerId ? await customerItems(customerId) : [];
  const lines = rows
    .map((r) => {
      const remaining = r.item.qty - r.invoiced;
      return {
        projectItemId: r.item.id,
        projectId: r.item.project.id,
        project: r.item.project.code.split("/")[0],
        label: [r.item.name, r.item.fabric, r.item.color, r.item.size].filter(Boolean).join(" · "),
        qty: r.item.qty,
        shipped: r.shipped,
        invoiced: r.invoiced,
        remaining,
        suggested: Math.max(Math.min(r.shipped - r.invoiced, remaining), 0),
        unitPrice: r.item.unitPrice,
      };
    })
    .filter((l) => l.remaining > 0);

  const projectIds = [...new Set(lines.map((l) => l.projectId))];
  const avail = await availableDp(projectIds);
  const dps = projectIds.map((id) => ({
    projectId: id,
    project: lines.find((l) => l.projectId === id)!.project,
    available: avail.get(id) ?? 0,
  }));

  return (
    <>
      <PageHeader title="Invoice baru" description="Satu invoice boleh menagih beberapa proyek milik pelanggan yang sama." />
      <div className="mb-4">
        <SelectFilter param="pelanggan" value={customerId} options={customers} emptyOption="Pilih pelanggan…" label="Pelanggan" className="w-72" />
      </div>
      {customerId && (
        <InvoiceForm key={customerId} customerId={customerId} today={todayInput()} lines={lines} dps={dps} />
      )}
      {!customerId && <p className="text-sm text-muted-foreground">Jatuh tempo bisa diisi, mis. {toInputDate(addDays(today(), 3))} (H+3).</p>}
    </>
  );
}
