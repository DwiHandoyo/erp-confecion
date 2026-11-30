import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { EntityDialog } from "@/components/entity-dialog";
import type { FieldDef } from "@/components/fields";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/stat";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatRupiah } from "@/lib/format";
import { SERVICE_LABEL, toOptions } from "@/lib/labels";
import { lookupOptions } from "@/lib/options";
import { saveProduct, toggleProduct } from "./actions";

export const metadata: Metadata = { title: "Produk" };

export default async function ProductsPage() {
  await requireRole("OWNER", "ADMIN");
  const products = await db.product.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] });
  const [types, fabrics] = await Promise.all([
    lookupOptions(
      "JENIS_PRODUK",
      products.map((p) => p.type),
    ),
    lookupOptions(
      "KAIN",
      products.map((p) => p.mainFabric),
    ),
  ]);

  const fields: FieldDef[] = [
    { name: "name", label: "Nama produk / artikel", required: true, wide: true, placeholder: "mis. Kemeja Halden" },
    { name: "type", label: "Jenis produk", type: "select", options: types, emptyOption: "–" },
    { name: "mainFabric", label: "Bahan utama", type: "select", options: fabrics, emptyOption: "–" },
    { name: "service", label: "Layanan", type: "select", options: toOptions(SERVICE_LABEL), required: true },
    { name: "sellPrice", label: "Harga jual standar (Rp/pcs)", type: "money" },
    { name: "costPrice", label: "Harga pokok (Rp/pcs)", type: "money" },
    { name: "notes", label: "Catatan", type: "textarea", wide: true },
  ];

  return (
    <>
      <PageHeader
        title="Produk"
        description="Daftar artikel. Warna dan size dipilih per item saat membuat proyek."
        actions={
          <EntityDialog
            title="Tambah produk"
            trigger="Tambah produk"
            fields={fields}
            values={{ service: "CMT" }}
            action={saveProduct}
          />
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead>Bahan utama</TableHead>
              <TableHead>Layanan</TableHead>
              <TableHead className="text-right">Harga jual</TableHead>
              <TableHead className="text-right">Harga pokok</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 && <EmptyRow colSpan={8}>Belum ada produk.</EmptyRow>}
            {products.map((p) => (
              <TableRow key={p.id} className={p.active ? undefined : "text-muted-foreground"}>
                <TableCell className="font-mono text-xs">{p.code}</TableCell>
                <TableCell className="font-medium">
                  {p.name}
                  {!p.active && (
                    <Badge variant="outline" className="ml-2">
                      Nonaktif
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{p.type ?? "–"}</TableCell>
                <TableCell>{p.mainFabric ?? "–"}</TableCell>
                <TableCell>{SERVICE_LABEL[p.service]}</TableCell>
                <TableCell className="text-right tabular-nums">{p.sellPrice != null ? formatRupiah(p.sellPrice) : "–"}</TableCell>
                <TableCell className="text-right tabular-nums">{p.costPrice != null ? formatRupiah(p.costPrice) : "–"}</TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <EntityDialog
                      title={`Ubah ${p.code}`}
                      trigger="Ubah"
                      triggerVariant="ghost"
                      fields={fields}
                      hidden={{ id: p.id }}
                      values={{
                        name: p.name,
                        type: p.type ?? "",
                        mainFabric: p.mainFabric ?? "",
                        service: p.service,
                        sellPrice: p.sellPrice?.toString() ?? "",
                        costPrice: p.costPrice?.toString() ?? "",
                        notes: p.notes ?? "",
                      }}
                      action={saveProduct}
                    />
                    <ActionButton action={toggleProduct.bind(null, p.id)}>
                      {p.active ? "Nonaktifkan" : "Aktifkan"}
                    </ActionButton>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
