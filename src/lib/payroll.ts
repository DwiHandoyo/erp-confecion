import "server-only";
import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

export type ComputedLine = {
  employeeId: string;
  pieceQty: number;
  pieceAmount: number;
  days: number;
  dailyAmount: number;
  overtimeHours: number;
  overtimeAmount: number;
  mealAmount: number;
  workLogIds: string[];
  attendanceIds: string[];
};

/**
 * Hitung gaji per karyawan dari laporan kerja & absensi yang BELUM dibayar sampai akhir periode
 * (laporan minggu sebelumnya yang terlewat ikut terbayar).
 */
export async function computePayroll(tx: Tx, periodEnd: Date): Promise<ComputedLine[]> {
  const [logs, attendances] = await Promise.all([
    tx.workLog.findMany({ where: { payrollId: null, date: { lte: periodEnd } }, select: { id: true, employeeId: true, qty: true, total: true } }),
    tx.attendance.findMany({
      where: { payrollId: null, date: { lte: periodEnd } },
      include: { employee: { select: { dailyWage: true, overtimeRate: true } } },
    }),
  ]);

  const lines = new Map<string, ComputedLine>();
  const get = (employeeId: string) => {
    let l = lines.get(employeeId);
    if (!l) {
      l = {
        employeeId,
        pieceQty: 0,
        pieceAmount: 0,
        days: 0,
        dailyAmount: 0,
        overtimeHours: 0,
        overtimeAmount: 0,
        mealAmount: 0,
        workLogIds: [],
        attendanceIds: [],
      };
      lines.set(employeeId, l);
    }
    return l;
  };

  for (const log of logs) {
    const l = get(log.employeeId);
    l.pieceQty += log.qty;
    l.pieceAmount += log.total;
    l.workLogIds.push(log.id);
  }
  for (const a of attendances) {
    const l = get(a.employeeId);
    l.days += a.days;
    l.dailyAmount += Math.round(a.days * a.employee.dailyWage);
    l.overtimeHours += a.overtimeHours;
    l.overtimeAmount += Math.round(a.overtimeHours * a.employee.overtimeRate);
    l.mealAmount += a.mealAllowance;
    l.attendanceIds.push(a.id);
  }
  return [...lines.values()];
}

export const lineTotal = (l: {
  pieceAmount: number;
  dailyAmount: number;
  overtimeAmount: number;
  mealAmount: number;
  allowance: number;
  deduction: number;
}) => l.pieceAmount + l.dailyAmount + l.overtimeAmount + l.mealAmount + l.allowance - l.deduction;

/** Ganti isi baris gaji draft dengan hasil hitung terbaru, mempertahankan tunjangan/potongan/catatan. */
export async function writeLines(tx: Tx, payrollId: string, computed: ComputedLine[]) {
  const existing = await tx.payrollLine.findMany({ where: { payrollId } });
  await tx.payrollLine.deleteMany({ where: { payrollId } });
  for (const c of computed) {
    const keep = existing.find((e) => e.employeeId === c.employeeId);
    const allowance = keep?.allowance ?? 0;
    const deduction = keep?.deduction ?? 0;
    const { workLogIds: _w, attendanceIds: _a, ...data } = c;
    await tx.payrollLine.create({
      data: { ...data, payrollId, allowance, deduction, notes: keep?.notes ?? null, total: lineTotal({ ...c, allowance, deduction }) },
    });
  }
}
