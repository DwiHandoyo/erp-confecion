import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { EntityDialog } from "@/components/entity-dialog";
import type { FieldDef } from "@/components/fields";
import { PageHeader } from "@/components/page-header";
import { EmptyRow, Stat } from "@/components/stat";
import { requireUser } from "@/lib/dal";
import { todayInput } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { lookupOptions } from "@/lib/options";
import { STOCK_STATUS_LABEL, getMaterialStocks } from "@/lib/stock";
import { saveMaterial, stockOpname, toggleMaterial } from "../actions";

export const metadata: Metadata = { title: "Stok Bahan Baku" };

const STATUS_VARIANT = { AMAN: "secondary", MENIPIS: "default", HABIS: "destructive" } as const;

export default async function StockPage() {
  const user = await requireUser();
  const canEdit = user.role !== "PRODUKSI";
  const materials = await getMaterialStocks();
  const [categories, units] = await Promise.all([
    lookupOptions(
      "KATEGORI_BAHAN",
      materials.map((m) => m.category),
    ),
    lookupOptions(
      "SATUAN",
      materials.map((m) => m.unit),
    ),
  ]);

  const fields: FieldDef[] = [
    { name: "name", label: "Nama bahan", required: true, wide: true, placeholder: "mis. Kain Twill Navy" },
    { name: "category", label: "Kategori", type: "select", options: categories, emptyOption: "–" },
    { name: "unit", label: "Satuan", type: "select", options: units, required: true },
    { name: "openingStock", label: "Stok awal", type: "number" },
    { name: "minStock", label: "Stok minimum", type: "number", help: "Status jadi Menipis bila stok ≤ angka ini." },
    { name: "lastPrice", label: "Harga beli terakhir (Rp)", type: "money", help: "Terisi otomatis dari pembelian." },
    { name: "notes", label: "Catatan", type: "textarea", wide: true },
  ];
  const activeOptions = materials.filter((m) => m.active).map((m) => ({ value: m.id, label: `${m.name} (stok ${m.stock} ${m.unit})` }));
  const opnameFields: FieldDef[] = [
    { name: "materialId", label: "Bahan", type: "select", options: activeOptions, emptyOption: "Pilih bahan…", required: true, wide: true },
    { name: "date", label: "Tanggal", type: "date", required: true },
    { name: "physical", label: "Stok fisik hasil hitung", type: "number", required: true },
    { name: "notes", label: "Catatan", wide: true },
  ];

  const totalValue = materials.reduce((s, m) => s + m.value, 0);
  const low = materials.filter((m) => m.active && m.status !== "AMAN").length;

  return (
    <>
      <PageHeader
        title="Stok Bahan Baku"
        description="Stok akhir = stok awal + masuk (pembelian) − keluar (pemakaian proyek/retur) ± stok opname."
        actions={
          <div className="flex flex-wrap gap-2">
            <EntityDialog title="Stok opname" trigger="Stok opname" triggerVariant="outline" fields={opnameFields} values={{ date: todayInput() }} action={stockOpname} submitLabel="Sesuaikan stok" />
            {canEdit && (
              <EntityDialog title="Tambah bahan" trigger="Tambah bahan" fields={fields} values={{ unit: "meter", openingStock: "0", minStock: "0" }} action={saveMaterial} />
            )}
          </div>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        <Stat label="Jenis bahan aktif" value={materials.filter((m) => m.active).length} />
        <Stat label="Perlu restock" value={low} tone={low ? "negative" : undefined} hint="menipis atau habis" />
        {canEdit && <Stat label="Nilai stok" value={formatRupiah(totalValue)} hint="stok × harga beli terakhir" />}
      </div>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead className="text-right">Awal</TableHead>
              <TableHead className="text-right">Masuk</TableHead>
              <TableHead className="text-right">Keluar</TableHead>
              <TableHead className="text-right">Stok akhir</TableHead>
              <TableHead className="text-right">Min.</TableHead>
              {canEdit && <TableHead className="text-right">Harga</TableHead>}
              {canEdit && <TableHead className="text-right">Nilai</TableHead>}
              <TableHead>Status</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {materials.length === 0 && <EmptyRow colSpan={12}>Belum ada bahan.</EmptyRow>}
            {materials.map((m) => (
              <TableRow key={m.id} className={m.active ? undefined : "text-muted-foreground"}>
                <TableCell className="font-mono text-xs">{m.code}</TableCell>
                <TableCell>
                  <Link href={`/gudang/stok/${m.id}`} className="font-medium text-primary hover:underline">
                    {m.name}
                  </Link>
                </TableCell>
                <TableCell>{m.category ?? "–"}</TableCell>
                <TableCell className="text-right tabular-nums">{m.openingStock}</TableCell>
                <TableCell className="text-right tabular-nums">{m.stockIn}</TableCell>
                <TableCell className="text-right tabular-nums">{m.stockOut}</TableCell>
                <TableCell className="text-right font-medium tabular-nums">
                  {m.stock} {m.unit}
                  {m.adjust !== 0 && <div className="text-xs font-normal text-muted-foreground">opname {m.adjust > 0 ? "+" : ""}{m.adjust}</div>}
                </TableCell>
                <TableCell className="text-right tabular-nums">{m.minStock}</TableCell>
                {canEdit && <TableCell className="text-right tabular-nums">{formatRupiah(m.lastPrice)}</TableCell>}
                {canEdit && <TableCell className="text-right tabular-nums">{formatRupiah(m.value)}</TableCell>}
                <TableCell>{m.active ? <Badge variant={STATUS_VARIANT[m.status]}>{STOCK_STATUS_LABEL[m.status]}</Badge> : <Badge variant="outline">Nonaktif</Badge>}</TableCell>
                <TableCell>
                  {canEdit && (
                    <div className="flex justify-end">
                      <EntityDialog
                        title={`Ubah ${m.code}`}
                        trigger="Ubah"
                        triggerVariant="ghost"
                        fields={fields}
                        hidden={{ id: m.id }}
                        values={{
                          name: m.name,
                          category: m.category ?? "",
                          unit: m.unit,
                          openingStock: String(m.openingStock),
                          minStock: String(m.minStock),
                          lastPrice: String(m.lastPrice),
                          notes: m.notes ?? "",
                        }}
                        action={saveMaterial}
                      />
                      <ActionButton action={toggleMaterial.bind(null, m.id)}>{m.active ? "Nonaktifkan" : "Aktifkan"}</ActionButton>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {canEdit && materials.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={9}>Total nilai stok</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(totalValue)}</TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </Card>
    </>
  );
}
