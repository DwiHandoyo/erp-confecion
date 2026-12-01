import type { Metadata } from "next";
import Link from "next/link";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { MonthFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { EmptyRow, Stat } from "@/components/stat";
import { requireRole } from "@/lib/dal";
import { formatDate, formatDay, monthRange, readMonthParams } from "@/lib/dates";
import { cashBalanceAt, cashEntries } from "@/lib/finance";
import { formatRupiah } from "@/lib/format";

export const metadata: Metadata = { title: "Arus Kas" };

export default async function CashFlowPage({ searchParams }: PageProps<"/keuangan/arus-kas">) {
  await requireRole("OWNER", "ADMIN");
  const { month, year } = readMonthParams(await searchParams);
  const { start, end } = monthRange(year, month);
  const { balance: opening, openingDate } = await cashBalanceAt(start);
  // Transaksi sebelum tanggal saldo awal tidak dihitung.
  const entries = (await cashEntries(start, end)).filter((e) => e.date >= openingDate);

  const rows: { e: (typeof entries)[number]; balance: number }[] = [];
  for (const e of entries) {
    const prev = rows.length ? rows[rows.length - 1].balance : opening;
    rows.push({ e, balance: prev + e.amountIn - e.amountOut });
  }
  const totalIn = entries.reduce((s, e) => s + e.amountIn, 0);
  const totalOut = entries.reduce((s, e) => s + e.amountOut, 0);
  const closing = opening + totalIn - totalOut;

  return (
    <>
      <PageHeader
        title="Arus Kas"
        description="Disusun otomatis dari pembayaran masuk, biaya operasional, gaji, dan pembelian bahan."
        actions={<MonthFilter month={month} year={year} />}
      />
      {start < openingDate && (
        <Alert className="mb-4">
          <AlertDescription>
            Saldo awal kas berlaku mulai {formatDate(openingDate)} (atur di Pengaturan). Transaksi sebelum tanggal itu tidak dihitung.
          </AlertDescription>
        </Alert>
      )}
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Saldo awal bulan" value={formatRupiah(opening)} />
        <Stat label="Pemasukan" value={formatRupiah(totalIn)} tone="positive" />
        <Stat label="Pengeluaran" value={formatRupiah(totalOut)} tone="negative" />
        <Stat label="Saldo akhir" value={formatRupiah(closing)} hint={totalIn >= totalOut ? "💰 arus kas positif" : "⚠️ arus kas negatif"} />
      </div>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead>Jenis</TableHead>
              <TableHead>Referensi</TableHead>
              <TableHead>Keterangan</TableHead>
              <TableHead className="text-right">Masuk</TableHead>
              <TableHead className="text-right">Keluar</TableHead>
              <TableHead className="text-right">Saldo</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow className="bg-muted/30">
              <TableCell colSpan={6} className="font-medium">
                Saldo awal
              </TableCell>
              <TableCell className="text-right font-medium tabular-nums">{formatRupiah(opening)}</TableCell>
            </TableRow>
            {rows.length === 0 && <EmptyRow colSpan={7}>Tidak ada transaksi di bulan ini.</EmptyRow>}
            {rows.map(({ e, balance }) => (
              <TableRow key={`${e.kind}-${e.id}`}>
                <TableCell className="whitespace-nowrap">{formatDay(e.date)}</TableCell>
                <TableCell>{e.kind}</TableCell>
                <TableCell className="max-w-48 truncate">
                  {e.href ? (
                    <Link href={e.href} className="text-primary hover:underline">
                      {e.ref}
                    </Link>
                  ) : (
                    e.ref
                  )}
                </TableCell>
                <TableCell className="max-w-80 truncate" title={e.description}>
                  {e.description}
                </TableCell>
                <TableCell className="text-right tabular-nums text-emerald-700">{e.amountIn ? formatRupiah(e.amountIn) : ""}</TableCell>
                <TableCell className="text-right tabular-nums text-destructive">{e.amountOut ? formatRupiah(e.amountOut) : ""}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(balance)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={4}>Total bulan ini</TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(totalIn)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(totalOut)}</TableCell>
              <TableCell className="text-right tabular-nums">{formatRupiah(closing)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Card>
    </>
  );
}
