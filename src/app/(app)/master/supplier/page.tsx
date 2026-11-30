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
import { lookupOptions } from "@/lib/options";
import { saveSupplier, toggleSupplier } from "./actions";

export const metadata: Metadata = { title: "Supplier" };

export default async function SuppliersPage() {
  await requireRole("OWNER", "ADMIN");
  const suppliers = await db.supplier.findMany({ orderBy: [{ active: "desc" }, { code: "asc" }] });
  const categories = await lookupOptions(
    "KATEGORI_BAHAN",
    suppliers.map((s) => s.category),
  );

  const fields: FieldDef[] = [
    { name: "name", label: "Nama supplier", required: true },
    { name: "category", label: "Jenis barang", type: "select", options: categories, emptyOption: "–" },
    { name: "pic", label: "Nama kontak (PIC)" },
    { name: "phone", label: "Nomor telepon" },
    { name: "address", label: "Alamat", type: "textarea", wide: true },
    { name: "bankName", label: "Nama bank" },
    { name: "bankAccount", label: "Nomor rekening" },
    { name: "notes", label: "Catatan", type: "textarea", wide: true },
  ];

  return (
    <>
      <PageHeader
        title="Supplier"
        description="Pemasok kain, benang, plastik, dan bahan lain."
        actions={<EntityDialog title="Tambah supplier" trigger="Tambah supplier" fields={fields} action={saveSupplier} />}
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Jenis barang</TableHead>
              <TableHead>PIC</TableHead>
              <TableHead>Telepon</TableHead>
              <TableHead>Rekening</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {suppliers.length === 0 && <EmptyRow colSpan={7}>Belum ada supplier.</EmptyRow>}
            {suppliers.map((s) => (
              <TableRow key={s.id} className={s.active ? undefined : "text-muted-foreground"}>
                <TableCell className="font-mono text-xs">{s.code}</TableCell>
                <TableCell className="font-medium">
                  {s.name}
                  {!s.active && (
                    <Badge variant="outline" className="ml-2">
                      Nonaktif
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{s.category ?? "–"}</TableCell>
                <TableCell>{s.pic ?? "–"}</TableCell>
                <TableCell>{s.phone ?? "–"}</TableCell>
                <TableCell>{s.bankAccount ? `${s.bankName ?? ""} ${s.bankAccount}` : "–"}</TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <EntityDialog
                      title={`Ubah ${s.code}`}
                      trigger="Ubah"
                      triggerVariant="ghost"
                      fields={fields}
                      hidden={{ id: s.id }}
                      values={{
                        name: s.name,
                        category: s.category ?? "",
                        pic: s.pic ?? "",
                        phone: s.phone ?? "",
                        address: s.address ?? "",
                        bankName: s.bankName ?? "",
                        bankAccount: s.bankAccount ?? "",
                        notes: s.notes ?? "",
                      }}
                      action={saveSupplier}
                    />
                    <ActionButton action={toggleSupplier.bind(null, s.id)}>
                      {s.active ? "Nonaktifkan" : "Aktifkan"}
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
