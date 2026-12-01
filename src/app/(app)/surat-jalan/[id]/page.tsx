import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { PageHeader } from "@/components/page-header";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { daysBetween, formatDateLong, todayInput } from "@/lib/dates";
import { DELIVERY_STATUS_LABEL } from "@/lib/labels";
import { deleteDelivery } from "../actions";
import { ReceiveDialog } from "./receive-dialog";

export const metadata: Metadata = { title: "Surat jalan" };

export default async function DeliveryDetailPage({ params }: PageProps<"/surat-jalan/[id]">) {
  await requireUser();
  const { id } = await params;
  const d = await db.delivery.findUnique({
    where: { id },
    include: {
      customer: true,
      items: { include: { projectItem: { include: { project: { select: { id: true, code: true } } } } } },
    },
  });
  if (!d) notFound();
  const received = d.status === "DITERIMA";
  const label = (i: (typeof d.items)[number]) =>
    [i.projectItem.name, i.projectItem.fabric, i.projectItem.color, i.projectItem.size].filter(Boolean).join(" · ");
  const sent = d.items.reduce((s, i) => s + i.qty, 0);
  const got = d.items.reduce((s, i) => s + (i.receivedQty ?? 0), 0);

  return (
    <>
      <PageHeader
        title={d.code}
        description={`${d.customer.name} · dikirim ${formatDateLong(d.date)}${d.driver ? ` · driver ${d.driver}` : ""}${
          d.receivedDate ? ` · diterima ${formatDateLong(d.receivedDate)} (lead time ${daysBetween(d.date, d.receivedDate)} hari)` : ""
        }`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Badge variant={received ? "secondary" : "outline"} className="h-9 px-3">
              {DELIVERY_STATUS_LABEL[d.status]}
            </Badge>
            <Button variant="outline" asChild>
              <Link href={`/cetak/surat-jalan/${d.id}`} target="_blank">
                Cetak / PDF
              </Link>
            </Button>
            <ReceiveDialog
              deliveryId={d.id}
              today={todayInput()}
              received={received}
              lines={d.items.map((i) => ({
                id: i.id,
                label: label(i),
                qty: i.qty,
                receivedQty: i.receivedQty,
                rejectQty: i.rejectQty,
                photoUrl: i.photoUrl,
              }))}
            />
            {!received && (
              <ActionButton action={deleteDelivery.bind(null, d.id)} confirm={`Hapus ${d.code}?`} redirectTo="/surat-jalan" size="default">
                Hapus
              </ActionButton>
            )}
          </div>
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Proyek</TableHead>
              <TableHead>Item</TableHead>
              <TableHead className="text-right">Qty kirim</TableHead>
              <TableHead className="text-right">Diterima</TableHead>
              <TableHead className="text-right">Selisih</TableHead>
              <TableHead className="text-right">Reject</TableHead>
              <TableHead>Foto</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {d.items.map((i) => (
              <TableRow key={i.id}>
                <TableCell>
                  <Link href={`/proyek/${i.projectItem.project.id}`} className="font-mono text-xs text-primary hover:underline">
                    {i.projectItem.project.code.split("/")[0]}
                  </Link>
                </TableCell>
                <TableCell>{label(i)}</TableCell>
                <TableCell className="text-right tabular-nums">{i.qty}</TableCell>
                <TableCell className="text-right tabular-nums">{received ? i.receivedQty : "–"}</TableCell>
                <TableCell className="text-right tabular-nums">{received ? (i.receivedQty ?? 0) - i.qty : "–"}</TableCell>
                <TableCell className="text-right tabular-nums">{i.rejectQty || ""}</TableCell>
                <TableCell>
                  {i.photoUrl && (
                    <a href={i.photoUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                      Lihat
                    </a>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2}>Total</TableCell>
              <TableCell className="text-right tabular-nums">{sent}</TableCell>
              <TableCell className="text-right tabular-nums">{received ? got : "–"}</TableCell>
              <TableCell className="text-right tabular-nums">{received ? got - sent : "–"}</TableCell>
              <TableCell colSpan={2} />
            </TableRow>
          </TableFooter>
        </Table>
      </Card>
      {d.notes && <p className="mt-4 text-sm text-muted-foreground">Keterangan: {d.notes}</p>}
    </>
  );
}
