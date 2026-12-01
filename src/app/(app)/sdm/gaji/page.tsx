import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EntityDialog } from "@/components/entity-dialog";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/stat";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDate, todayInput } from "@/lib/dates";
import { HARI, formatRupiah } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { createPayroll } from "./actions";

export const metadata: Metadata = { title: "Penggajian Mingguan" };

export default async function PayrollsPage() {
  await requireRole("OWNER", "ADMIN");
  const [payrolls, settings] = await Promise.all([
    db.payroll.findMany({ orderBy: { periodStart: "desc" }, include: { lines: { select: { total: true } } } }),
    getSettings(),
  ]);

  return (
    <>
      <PageHeader
        title="Penggajian Mingguan"
        description={`Periode mulai hari ${HARI[settings.payrollWeekStart]}, gajian hari ${HARI[settings.payrollPayDay]} (atur di Pengaturan). Gaji dihitung otomatis dari laporan kerja & absensi yang belum dibayar.`}
        actions={
          <EntityDialog
            title="Buat gaji mingguan"
            description="Pilih tanggal mana saja di minggu tersebut. Bila periode itu sudah ada, Anda diarahkan ke sana."
            trigger="Buat gaji minggu ini"
            fields={[{ name: "date", label: "Tanggal di minggu gaji", type: "date", required: true }]}
            values={{ date: todayInput() }}
            action={createPayroll}
            submitLabel="Hitung gaji"
          />
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Periode</TableHead>
              <TableHead className="text-right">Karyawan</TableHead>
              <TableHead className="text-right">Total gaji</TableHead>
              <TableHead>Tanggal bayar</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payrolls.length === 0 && <EmptyRow colSpan={6}>Belum ada data gaji.</EmptyRow>}
            {payrolls.map((p) => (
              <TableRow key={p.id}>
                <TableCell>
                  <Link href={`/sdm/gaji/${p.id}`} className="font-mono text-xs text-primary hover:underline">
                    {p.code}
                  </Link>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {formatDate(p.periodStart)} – {formatDate(p.periodEnd)}
                </TableCell>
                <TableCell className="text-right tabular-nums">{p.lines.length}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(p.lines.reduce((s, l) => s + l.total, 0))}</TableCell>
                <TableCell>{formatDate(p.payDate)}</TableCell>
                <TableCell>
                  <Badge variant={p.status === "DIBAYAR" ? "secondary" : "outline"}>{p.status === "DIBAYAR" ? "Dibayar" : "Draft"}</Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
