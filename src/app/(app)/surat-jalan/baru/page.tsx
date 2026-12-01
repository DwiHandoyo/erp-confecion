import type { Metadata } from "next";
import { SelectFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { customerItems } from "@/lib/billing";
import { requireUser } from "@/lib/dal";
import { todayInput } from "@/lib/dates";
import { customerOptions } from "@/lib/options";
import { DeliveryForm } from "../delivery-form";

export const metadata: Metadata = { title: "Surat jalan baru" };

export default async function NewDeliveryPage({ searchParams }: PageProps<"/surat-jalan/baru">) {
  await requireUser();
  const sp = await searchParams;
  const customerId = typeof sp.pelanggan === "string" ? sp.pelanggan : "";
  const customers = await customerOptions();
  const rows = customerId ? await customerItems(customerId) : [];
  const lines = rows
    .map((r) => ({
      projectItemId: r.item.id,
      project: r.item.project.code.split("/")[0],
      label: [r.item.name, r.item.fabric, r.item.color, r.item.size].filter(Boolean).join(" · "),
      qty: r.item.qty,
      produced: r.produced,
      shipped: r.shipped,
      remaining: r.item.qty - r.shipped,
    }))
    .filter((l) => l.remaining > 0);

  return (
    <>
      <PageHeader title="Surat jalan baru" description="Pilih pelanggan, lalu isi qty yang dikirim. Satu surat jalan boleh berisi beberapa proyek." />
      <div className="mb-4">
        <SelectFilter param="pelanggan" value={customerId} options={customers} emptyOption="Pilih pelanggan…" label="Pelanggan" className="w-72" />
      </div>
      {customerId && <DeliveryForm key={customerId} customerId={customerId} today={todayInput()} lines={lines} />}
    </>
  );
}
