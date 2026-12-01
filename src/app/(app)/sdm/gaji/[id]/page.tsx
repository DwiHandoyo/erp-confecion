import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { EntityDialog } from "@/components/entity-dialog";
import { PageHeader } from "@/components/page-header";
import { EmptyRow, Stat } from "@/components/stat";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDate, formatDateLong, todayInput } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { WAGE_LABEL } from "@/lib/labels";
import { deletePayroll, payPayroll, refreshPayroll, unpayPayroll, updatePayrollLine } from "../actions";

export const metadata: Metadata = { title: "Detail gaji" };

export default async function PayrollDetailPage({ params }: PageProps<"/sdm/gaji/[id]">) {
  const user = await requireRole("OWNER", "ADMIN");
  const { id } = await params;
  const p = await db.payroll.findUnique({
    where: { id },
    include: {
      lines: { include: { employee: true }, orderBy: { employee: { name: "asc" } } },
      expenses: true,
    },
  });
  if (!p) notFound();
  const draft = p.status === "DRAFT";
  const sum = (k: "pieceAmount" | "dailyAmount" | "overtimeAmount" | "mealAmount" | "allowance" | "deduction" | "total") =>
    p.lines.reduce((s, l) => s + l[k], 0);

  return (
    <>
      <PageHeader
        title={p.code}
        description={`Periode ${formatDateLong(p.periodStart)} – ${formatDateLong(p.periodEnd)}${p.payDate ? ` · dibayar ${formatDateLong(p.payDate)}` : ""}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={draft ? "outline" : "secondary"} className="h-9 px-3">
              {draft ? "Draft" : "Dibayar"}
            </Badge>
            <Button variant="outline" asChild>
              <Link href={`/cetak/slip-gaji/${p.id}`} target="_blank">
                Cetak slip gaji
              </Link>
            </Button>
            {draft ? (
              <>
                <ActionButton action={refreshPayroll.bind(null, p.id)} variant="outline" size="default">
                  Hitung ulang
                </ActionButton>
                <EntityDialog
                  title={`Bayar ${p.code}`}
                  description="Laporan kerja & absensi akan dikunci, dan total gaji dicatat sebagai pengeluaran di Arus Kas."
                  trigger="Tandai dibayar"
                  fields={[{ name: "payDate", label: "Tanggal bayar", type: "date", required: true }]}
                  hidden={{ id: p.id }}
                  values={{ payDate: todayInput() }}
                  action={payPayroll}
                  submitLabel="Tandai dibayar"
                />
                <ActionButton action={deletePayroll.bind(null, p.id)} confirm={`Hapus ${p.code}?`} redirectTo="/sdm/gaji" size="default">
                  Hapus
                </ActionButton>
              </>
            ) : (
              user.role === "OWNER" && (
                <ActionButton
                  action={unpayPayroll.bind(null, p.id)}
                  confirm="Batalkan pembayaran? Laporan kerja & absensi dibuka lagi dan pengeluaran gaji dihapus dari Arus Kas."
                  size="default"
                >
                  Batalkan pembayaran
                </ActionButton>
              )
            )}
          </div>
        }
      />

      {draft && (
        <Alert className="mb-4">
          <AlertDescription>
            Draft memakai laporan kerja & absensi yang belum dibayar sampai {formatDate(p.periodEnd)}. Klik <b>Hitung ulang</b> setelah ada laporan baru.
          </AlertDescription>
        </Alert>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Stat label="Gaji borongan" value={formatRupiah(sum("pieceAmount"))} />
        <Stat label="Gaji harian + lembur" value={formatRupiah(sum("dailyAmount") + sum("overtimeAmount"))} />
        <Stat label="Uang makan" value={formatRupiah(sum("mealAmount"))} />
        <Stat label="Total take home pay" value={formatRupiah(sum("total"))} />
      </div>

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Karyawan</TableHead>
              <TableHead>Sistem</TableHead>
              <TableHead className="text-right">Pcs</TableHead>
              <TableHead className="text-right">Borongan</TableHead>
              <TableHead className="text-right">Hari</TableHead>
              <TableHead className="text-right">Harian</TableHead>
              <TableHead className="text-right">Lembur</TableHead>
              <TableHead className="text-right">Makan</TableHead>
              <TableHead className="text-right">Tunjangan</TableHead>
              <TableHead className="text-right">Potongan</TableHead>
              <TableHead className="text-right">Take home pay</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {p.lines.length === 0 && <EmptyRow colSpan={12}>Tidak ada laporan kerja / absensi yang belum dibayar sampai akhir periode.</EmptyRow>}
            {p.lines.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="font-medium">
                  {l.employee.name}
                  {l.notes && <div className="text-xs font-normal text-muted-foreground">{l.notes}</div>}
                </TableCell>
                <TableCell>{WAGE_LABEL[l.employee.wageType]}</TableCell>
                <TableCell className="text-right tabular-nums">{l.pieceQty || ""}</TableCell>
                <TableCell className="text-right tabular-nums">{l.pieceAmount ? formatRupiah(l.pieceAmount) : ""}</TableCell>
                <TableCell className="text-right tabular-nums">{l.days || ""}</TableCell>
                <TableCell className="text-right tabular-nums">{l.dailyAmount ? formatRupiah(l.dailyAmount) : ""}</TableCell>
                <TableCell className="text-right tabular-nums">{l.overtimeAmount ? formatRupiah(l.overtimeAmount) : ""}</TableCell>
                <TableCell className="text-right tabular-nums">{l.mealAmount ? formatRupiah(l.mealAmount) : ""}</TableCell>
                <TableCell className="text-right tabular-nums">{l.allowance ? formatRupiah(l.allowance) : ""}</TableCell>
                <TableCell className="text-right tabular-nums">{l.deduction ? `−${formatRupiah(l.deduction)}` : ""}</TableCell>
                <TableCell className="text-right font-semibold tabular-nums">{formatRupiah(l.total)}</TableCell>
                <TableCell>
                  {draft && (
                    <EntityDialog
                      title={`Tunjangan / potongan · ${l.employee.name}`}
                      trigger="Ubah"
                      triggerVariant="ghost"
                      fields={[
                        { name: "allowance", label: "Tunjangan (Rp)", type: "money" },
                        { name: "deduction", label: "Potongan / kasbon (Rp)", type: "money" },
                        { name: "notes", label: "Catatan", wide: true },
                      ]}
                      hidden={{ lineId: l.id }}
                      values={{ allowance: String(l.allowance), deduction: String(l.deduction), notes: l.notes ?? "" }}
                      action={updatePayrollLine}
                    />
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {p.lines.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={3}>Total</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(sum("pieceAmount"))}</TableCell>
                <TableCell />
                <TableCell className="text-right tabular-nums">{formatRupiah(sum("dailyAmount"))}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(sum("overtimeAmount"))}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(sum("mealAmount"))}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(sum("allowance"))}</TableCell>
                <TableCell className="text-right tabular-nums">−{formatRupiah(sum("deduction"))}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(sum("total"))}</TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </Card>

      {p.expenses.length > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Tercatat di Arus Kas: {p.expenses.map((e) => `${e.category} ${formatRupiah(e.amount)}`).join(" · ")}
        </p>
      )}
    </>
  );
}
