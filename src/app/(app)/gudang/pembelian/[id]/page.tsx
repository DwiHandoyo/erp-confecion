import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { PageHeader } from "@/components/page-header";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDateLong } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { deletePurchase } from "../../actions";

export const metadata: Metadata = { title: "Detail pembelian" };

export default async function PurchaseDetailPage({ params }: PageProps<"/gudang/pembelian/[id]">) {
  await requireRole("OWNER", "ADMIN");
  const { id } = await params;
  const p = await db.purchase.findUnique({
    where: { id },
    include: { supplier: true, items: { include: { material: true } } },
  });
  if (!p) notFound();
  const total = p.items.reduce((s, i) => s + i.total, 0);

  return (
    <>
      <PageHeader
        title={p.code}
        description={`${p.supplier.name} · ${formatDateLong(p.date)}${p.notes ? ` · ${p.notes}` : ""}`}
        actions={
          <ActionButton
            action={deletePurchase.bind(null, p.id)}
            confirm={`Hapus ${p.code}? Stok masuk dari pembelian ini ikut dibatalkan.`}
            redirectTo="/gudang/pembelian"
            variant="outline"
            size="default"
          >
            Hapus pembelian
          </ActionButton>
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Bahan</TableHead>
              <TableHead className="text-right">Jumlah</TableHead>
              <TableHead className="text-right">Harga satuan</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {p.items.map((i) => (
              <TableRow key={i.id}>
                <TableCell className="font-mono text-xs">{i.material.code}</TableCell>
                <TableCell className="font-medium">{i.material.name}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {i.qty} {i.material.unit}
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(i.unitPrice)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(i.total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={4}>Total</TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(total)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Card>
    </>
  );
}
