import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { EntityDialog } from "@/components/entity-dialog";
import type { FieldDef } from "@/components/fields";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/stat";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDate, toInputDate } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { deleteAsset, saveAsset } from "./actions";

export const metadata: Metadata = { title: "Aset" };

const FIELDS: FieldDef[] = [
  { name: "name", label: "Nama mesin / aset", required: true },
  { name: "brand", label: "Merk" },
  { name: "quantity", label: "Jumlah", type: "money", required: true },
  { name: "price", label: "Harga satuan (Rp)", type: "money", required: true },
  { name: "purchaseDate", label: "Tanggal beli", type: "date" },
  { name: "notes", label: "Catatan", type: "textarea", wide: true },
];

export default async function AssetsPage() {
  await requireRole("OWNER", "ADMIN");
  const assets = await db.asset.findMany({ orderBy: { name: "asc" } });
  const total = assets.reduce((s, a) => s + a.quantity * a.price, 0);

  return (
    <>
      <PageHeader
        title="Aset"
        description="Mesin dan peralatan produksi."
        actions={
          <EntityDialog
            title="Tambah aset"
            trigger="Tambah aset"
            fields={FIELDS}
            values={{ quantity: "1" }}
            action={saveAsset}
          />
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Mesin / aset</TableHead>
              <TableHead>Merk</TableHead>
              <TableHead className="text-right">Jumlah</TableHead>
              <TableHead className="text-right">Harga</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Tgl beli</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {assets.length === 0 && <EmptyRow colSpan={7}>Belum ada aset.</EmptyRow>}
            {assets.map((a) => (
              <TableRow key={a.id}>
                <TableCell className="font-medium">{a.name}</TableCell>
                <TableCell>{a.brand ?? "–"}</TableCell>
                <TableCell className="text-right tabular-nums">{a.quantity}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(a.price)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(a.quantity * a.price)}</TableCell>
                <TableCell>{formatDate(a.purchaseDate)}</TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <EntityDialog
                      title="Ubah aset"
                      trigger="Ubah"
                      triggerVariant="ghost"
                      fields={FIELDS}
                      hidden={{ id: a.id }}
                      values={{
                        name: a.name,
                        brand: a.brand ?? "",
                        quantity: String(a.quantity),
                        price: String(a.price),
                        purchaseDate: toInputDate(a.purchaseDate),
                        notes: a.notes ?? "",
                      }}
                      action={saveAsset}
                    />
                    <ActionButton action={deleteAsset.bind(null, a.id)} confirm={`Hapus aset "${a.name}"?`}>
                      Hapus
                    </ActionButton>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {assets.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={4}>Total aset</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(total)}</TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </Card>
    </>
  );
}
