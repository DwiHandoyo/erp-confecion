import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { EntityDialog } from "@/components/entity-dialog";
import type { FieldDef } from "@/components/fields";
import { PageHeader } from "@/components/page-header";
import { EmptyRow, Stat } from "@/components/stat";
import { PAYMENT_STATUS_LABEL, invoiceInclude, invoiceTotals } from "@/lib/billing";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDate, formatDateLong, todayInput } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { PAYMENT_TYPE_LABEL } from "@/lib/labels";
import { deletePayment, savePayment } from "../../pembayaran/actions";
import { deleteInvoice, publishInvoice } from "../actions";

export const metadata: Metadata = { title: "Invoice" };

const PAYMENT_FIELDS: FieldDef[] = [
  { name: "date", label: "Tanggal bayar", type: "date", required: true },
  {
    name: "type",
    label: "Jenis",
    type: "select",
    options: [
      { value: "TERMIN", label: "Termin" },
      { value: "PELUNASAN", label: "Pelunasan" },
    ],
    required: true,
  },
  { name: "amount", label: "Nominal (Rp)", type: "money", required: true },
  { name: "method", label: "Metode", placeholder: "Transfer BCA" },
  { name: "notes", label: "Keterangan", wide: true },
];

export default async function InvoiceDetailPage({ params }: PageProps<"/invoice/[id]">) {
  await requireRole("OWNER", "ADMIN");
  const { id } = await params;
  const inv = await db.invoice.findUnique({ where: { id }, include: invoiceInclude });
  if (!inv) notFound();
  const t = invoiceTotals(inv);
  const draft = inv.status === "DRAFT";

  return (
    <>
      <PageHeader
        title={inv.code}
        description={`${inv.customer.name} · ${formatDateLong(inv.date)}${inv.dueDate ? ` · jatuh tempo ${formatDateLong(inv.dueDate)}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {draft ? <Badge variant="outline">Draft</Badge> : <Badge>{PAYMENT_STATUS_LABEL[t.status]}</Badge>}
            <Button variant="outline" asChild>
              <Link href={`/cetak/invoice/${inv.id}`} target="_blank">
                Cetak / PDF
              </Link>
            </Button>
            {draft && (
              <>
                <ActionButton action={publishInvoice.bind(null, inv.id)} confirm="Terbitkan invoice? Setelah terbit, item dan harga dikunci." variant="default" size="default">
                  Terbitkan
                </ActionButton>
                <ActionButton action={deleteInvoice.bind(null, inv.id)} confirm={`Hapus draft ${inv.code}?`} redirectTo="/invoice" size="default">
                  Hapus draft
                </ActionButton>
              </>
            )}
            {!draft && t.remaining > 0 && (
              <EntityDialog
                title="Catat pembayaran"
                trigger="Catat pembayaran"
                fields={PAYMENT_FIELDS}
                hidden={{ invoiceId: inv.id }}
                values={{ date: todayInput(), type: "PELUNASAN", amount: String(t.remaining), method: "Transfer" }}
                action={savePayment}
              />
            )}
          </div>
        }
      />

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <Stat label="Subtotal" value={formatRupiah(t.subtotal)} />
        <Stat label="DP dipotong" value={formatRupiah(t.dp)} />
        <Stat label="Total tagihan" value={formatRupiah(t.total)} hint={t.dp || inv.cashback ? `cashback ${formatRupiah(inv.cashback)}` : undefined} />
        <Stat label="Dibayar" value={formatRupiah(t.paid)} />
        <Stat label="Sisa" value={formatRupiah(t.remaining)} tone={t.remaining > 0 ? "negative" : "positive"} />
      </div>

      <Card className="mb-6 gap-0 py-0">
        <CardHeader className="py-4">
          <CardTitle className="text-base">Item</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Proyek</TableHead>
              <TableHead>Item</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Harga</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inv.items.map((i) => (
              <TableRow key={i.id}>
                <TableCell>
                  <Link href={`/proyek/${i.projectItem.project.id}`} className="font-mono text-xs text-primary hover:underline">
                    {i.projectItem.project.code.split("/")[0]}
                  </Link>
                </TableCell>
                <TableCell>{[i.projectItem.name, i.projectItem.size, i.projectItem.color].filter(Boolean).join(" - ")}</TableCell>
                <TableCell className="text-right tabular-nums">{i.qty}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(i.unitPrice)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(i.total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Card className="gap-0 py-0">
        <CardHeader className="py-4">
          <CardTitle className="text-base">Pembayaran</CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead>Metode</TableHead>
              <TableHead>Keterangan</TableHead>
              <TableHead className="text-right">Nominal</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {inv.payments.length === 0 && <EmptyRow colSpan={6}>{draft ? "Terbitkan invoice untuk mulai mencatat pembayaran." : "Belum ada pembayaran."}</EmptyRow>}
            {inv.payments.map((p) => (
              <TableRow key={p.id}>
                <TableCell>{formatDate(p.date)}</TableCell>
                <TableCell>{PAYMENT_TYPE_LABEL[p.type]}</TableCell>
                <TableCell>{p.method ?? "–"}</TableCell>
                <TableCell>{p.notes ?? ""}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(p.amount)}</TableCell>
                <TableCell>
                  <ActionButton action={deletePayment.bind(null, p.id)} confirm="Hapus pembayaran ini?">
                    Hapus
                  </ActionButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
      {inv.notes && <p className="mt-4 text-sm text-muted-foreground">Catatan: {inv.notes}</p>}
    </>
  );
}
