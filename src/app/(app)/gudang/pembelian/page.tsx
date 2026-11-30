import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MonthFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/stat";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDate, monthRange, readMonthParams } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Pembelian Bahan" };

export default async function PurchasesPage({ searchParams }: PageProps<"/gudang/pembelian">) {
  await requireRole("OWNER", "ADMIN");
  const { month, year } = readMonthParams(await searchParams);
  const { start, end } = monthRange(year, month);
  const purchases = await db.purchase.findMany({
    where: { date: { gte: start, lt: end } },
    orderBy: [{ date: "desc" }, { code: "desc" }],
    include: { supplier: { select: { name: true } }, items: { include: { material: { select: { name: true } } } } },
  });
  const total = purchases.reduce((s, p) => s + p.items.reduce((a, i) => a + i.total, 0), 0);

  return (
    <>
      <PageHeader
        title="Pembelian Bahan"
        description="Catatan pembelian ke supplier. Total pembelian masuk ke Arus Kas sebagai pengeluaran."
        actions={
          <div className="flex flex-wrap gap-2">
            <MonthFilter month={month} year={year} />
            <Button asChild>
              <Link href="/gudang/pembelian/baru">Pembelian baru</Link>
            </Button>
          </div>
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>No. PO</TableHead>
              <TableHead>Tanggal</TableHead>
              <TableHead>Supplier</TableHead>
              <TableHead>Barang</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {purchases.length === 0 && <EmptyRow colSpan={5}>Belum ada pembelian di bulan ini.</EmptyRow>}
            {purchases.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <Link href={`/gudang/pembelian/${p.id}`} className="font-mono text-xs text-primary hover:underline">
                    {p.code}
                  </Link>
                </TableCell>
                <TableCell className="whitespace-nowrap">{formatDate(p.date)}</TableCell>
                <TableCell>{p.supplier.name}</TableCell>
                <TableCell className="max-w-72 truncate">{p.items.map((i) => i.material.name).join(", ")}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(p.items.reduce((a, i) => a + i.total, 0))}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          {purchases.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={4}>Total bulan ini</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(total)}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </Card>
    </>
  );
}
