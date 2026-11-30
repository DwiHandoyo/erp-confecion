import type { Metadata } from "next";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DateFilter } from "@/components/filters";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/stat";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { formatDate, formatDateLong, parseDate, payrollWeek, todayInput } from "@/lib/dates";
import { getSettings } from "@/lib/settings";
import { AttendanceForm } from "./attendance-form";

export const metadata: Metadata = { title: "Absensi" };

export default async function AttendancePage({ searchParams }: PageProps<"/produksi/absensi">) {
  await requireUser();
  const sp = await searchParams;
  const dateStr = typeof sp.tanggal === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.tanggal) ? sp.tanggal : todayInput();
  const date = parseDate(dateStr);
  const settings = await getSettings();
  const week = payrollWeek(date, settings.payrollWeekStart);

  const [employees, todays, weekRows] = await Promise.all([
    db.employee.findMany({ where: { active: true, wageType: "HARIAN" }, orderBy: { name: "asc" } }),
    db.attendance.findMany({ where: { date }, include: { employee: true } }),
    db.attendance.findMany({
      where: { date: { gte: week.start, lte: week.end } },
      include: { employee: { select: { name: true } } },
    }),
  ]);

  // Karyawan harian aktif + siapa pun yang sudah punya absensi di tanggal ini.
  const list = [...employees];
  for (const a of todays) if (!list.some((e) => e.id === a.employeeId)) list.push(a.employee);
  const rows = list.map((e) => {
    const a = todays.find((x) => x.employeeId === e.id);
    return {
      employeeId: e.id,
      name: e.name,
      position: e.position ?? "",
      days: a ? String(a.days) : "1",
      overtimeHours: a ? String(a.overtimeHours) : "0",
      mealAllowance: a ? String(a.mealAllowance) : "0",
      notes: a?.notes ?? "",
      locked: Boolean(a?.payrollId),
    };
  });

  const recap = new Map<string, { name: string; days: number; overtime: number; meal: number }>();
  for (const a of weekRows) {
    const r = recap.get(a.employeeId) ?? { name: a.employee.name, days: 0, overtime: 0, meal: 0 };
    r.days += a.days;
    r.overtime += a.overtimeHours;
    r.meal += a.mealAllowance;
    recap.set(a.employeeId, r);
  }

  return (
    <>
      <PageHeader
        title="Absensi"
        description="Kehadiran karyawan harian. Dasar gaji harian = hari hadir × upah harian + lembur + uang makan."
        actions={<DateFilter param="tanggal" value={dateStr} label="Tanggal absensi" />}
      />
      <Card className="mb-6 gap-0 py-0">
        <CardHeader className="py-4">
          <CardTitle className="text-base">{formatDateLong(date)}</CardTitle>
          <CardDescription>
            {todays.length ? "Absensi tanggal ini sudah pernah disimpan." : "Belum disimpan — semua diisi Hadir secara default."}
          </CardDescription>
        </CardHeader>
        <AttendanceForm key={dateStr} date={dateStr} initial={rows} />
      </Card>

      <Card className="gap-0 py-0">
        <CardHeader className="py-4">
          <CardTitle className="text-base">
            Rekap minggu gaji {formatDate(week.start)} – {formatDate(week.end)}
          </CardTitle>
        </CardHeader>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Karyawan</TableHead>
              <TableHead className="text-right">Hari hadir</TableHead>
              <TableHead className="text-right">Lembur (jam)</TableHead>
              <TableHead className="text-right">Uang makan</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {recap.size === 0 && <EmptyRow colSpan={4}>Belum ada absensi minggu ini.</EmptyRow>}
            {[...recap.values()].map((r) => (
              <TableRow key={r.name}>
                <TableCell className="font-medium">{r.name}</TableCell>
                <TableCell className="text-right tabular-nums">{r.days}</TableCell>
                <TableCell className="text-right tabular-nums">{r.overtime}</TableCell>
                <TableCell className="text-right tabular-nums">{r.meal.toLocaleString("id-ID")}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
