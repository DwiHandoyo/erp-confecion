import type { Metadata } from "next";
import type { Prisma } from "@prisma/client";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { DateFilter, SelectFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/stat";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { formatDate, formatDay, parseDate, payrollWeek, toInputDate, todayInput } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { employeeOptions, itemLabel, lookupOptions, projectItemOptions } from "@/lib/options";
import { getSettings } from "@/lib/settings";
import { deleteWorkLog } from "../actions";
import { WorkLogDialog } from "./work-log-dialog";

export const metadata: Metadata = { title: "Laporan Kerja Harian" };

export default async function WorkLogsPage({ searchParams }: PageProps<"/produksi/laporan-kerja">) {
  await requireUser();
  const sp = await searchParams;
  const settings = await getSettings();
  const anchor = typeof sp.minggu === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.minggu) ? sp.minggu : todayInput();
  const week = payrollWeek(parseDate(anchor), settings.payrollWeekStart);
  const employee = typeof sp.karyawan === "string" ? sp.karyawan : "";

  const where: Prisma.WorkLogWhereInput = { date: { gte: week.start, lte: week.end } };
  if (employee) where.employeeId = employee;

  const logs = await db.workLog.findMany({
    where,
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    include: {
      employee: { select: { name: true } },
      projectItem: { include: { project: { select: { code: true } } } },
      payroll: { select: { status: true, code: true } },
    },
  });
  const [employees, workTypes, items] = await Promise.all([
    employeeOptions(),
    lookupOptions(
      "JENIS_PEKERJAAN",
      logs.map((l) => l.workType),
    ),
    projectItemOptions(logs.map((l) => l.projectItemId).filter((x): x is string => Boolean(x))),
  ]);

  const perEmployee = new Map<string, { name: string; qty: number; total: number }>();
  for (const l of logs) {
    const e = perEmployee.get(l.employeeId) ?? { name: l.employee.name, qty: 0, total: 0 };
    e.qty += l.qty;
    e.total += l.total;
    perEmployee.set(l.employeeId, e);
  }
  const totalQty = logs.reduce((s, l) => s + l.qty, 0);
  const totalPay = logs.reduce((s, l) => s + l.total, 0);
  const dialogProps = { employees, workTypes, items };

  return (
    <>
      <PageHeader
        title="Laporan Kerja Harian"
        description={`Minggu gaji ${formatDate(week.start)} – ${formatDate(week.end)}. Upah di sini = dasar gaji borongan dan HPP tenaga.`}
        actions={
          <WorkLogDialog
            trigger="add"
            initial={{
              date: todayInput(),
              employeeId: employee,
              workType: "Jahit",
              projectItemId: "",
              qty: "",
              rejectQty: "0",
              rate: "",
              notes: "",
            }}
            {...dialogProps}
          />
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Minggu yang memuat</span>
        <DateFilter param="minggu" value={anchor} label="Pilih minggu" />
        <SelectFilter param="karyawan" value={employee} options={employees} emptyOption="Semua karyawan" label="Filter karyawan" />
      </div>

      {perEmployee.size > 0 && (
        <Card className="mb-6 gap-0 py-0">
          <CardHeader className="py-4">
            <CardTitle className="text-base">Rekap minggu ini</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Karyawan</TableHead>
                <TableHead className="text-right">Total pcs</TableHead>
                <TableHead className="text-right">Total upah</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {[...perEmployee.values()]
                .sort((a, b) => b.total - a.total)
                .map((e) => (
                  <TableRow key={e.name}>
                    <TableCell className="font-medium">{e.name}</TableCell>
                    <TableCell className="text-right tabular-nums">{e.qty}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatRupiah(e.total)}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tanggal</TableHead>
              <TableHead>Karyawan</TableHead>
              <TableHead>Pekerjaan</TableHead>
              <TableHead>Item</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Reject</TableHead>
              <TableHead className="text-right">Tarif</TableHead>
              <TableHead className="text-right">Upah</TableHead>
              <TableHead>Gaji</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 && <EmptyRow colSpan={10}>Belum ada laporan kerja di minggu ini.</EmptyRow>}
            {logs.map((l) => (
              <TableRow key={l.id}>
                <TableCell className="whitespace-nowrap">{formatDay(l.date)}</TableCell>
                <TableCell className="font-medium">{l.employee.name}</TableCell>
                <TableCell>{l.workType}</TableCell>
                <TableCell className="max-w-72 truncate">
                  {l.projectItem ? itemLabel(l.projectItem, l.projectItem.project.code) : "–"}
                  {l.notes && <div className="text-xs text-muted-foreground">{l.notes}</div>}
                </TableCell>
                <TableCell className="text-right tabular-nums">{l.qty}</TableCell>
                <TableCell className="text-right tabular-nums">{l.rejectQty || ""}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(l.rate)}</TableCell>
                <TableCell className="text-right tabular-nums">{formatRupiah(l.total)}</TableCell>
                <TableCell>
                  {l.payrollId ? <Badge variant="secondary">Dibayar</Badge> : <Badge variant="outline">Belum</Badge>}
                </TableCell>
                <TableCell>
                  {!l.payrollId && (
                    <div className="flex justify-end">
                      <WorkLogDialog
                        trigger="edit"
                        initial={{
                          id: l.id,
                          date: toInputDate(l.date),
                          employeeId: l.employeeId,
                          workType: l.workType,
                          projectItemId: l.projectItemId ?? "",
                          qty: String(l.qty),
                          rejectQty: String(l.rejectQty),
                          rate: String(l.rate),
                          notes: l.notes ?? "",
                        }}
                        {...dialogProps}
                      />
                      <ActionButton action={deleteWorkLog.bind(null, l.id)} confirm="Hapus laporan kerja ini?">
                        Hapus
                      </ActionButton>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          {logs.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={4}>Total</TableCell>
                <TableCell className="text-right tabular-nums">{totalQty}</TableCell>
                <TableCell colSpan={2} />
                <TableCell className="text-right tabular-nums">{formatRupiah(totalPay)}</TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </Card>
    </>
  );
}
