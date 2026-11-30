// Kolom tanggal disimpan sebagai DATE (tanpa jam). Di JS diwakili Date pukul 00:00 UTC,
// sehingga semua format/hitungan tanggal di sini memakai UTC agar tidak bergeser zona waktu.

export const BULAN = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const ROMAWI = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];

export const romanMonth = (d: Date) => ROMAWI[d.getUTCMonth()];

/** "2026-11-30" → Date 00:00 UTC. */
export function parseDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/** Date → "2026-11-30" (untuk <input type="date">). */
export function toInputDate(d: Date | null | undefined): string {
  return d ? d.toISOString().slice(0, 10) : "";
}

/** Tanggal hari ini di Jakarta, sebagai "YYYY-MM-DD". */
export function todayInput(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export const today = () => parseDate(todayInput());

const fmtShort = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const fmtLong = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fmtDay = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

export const formatDate = (d: Date | null | undefined) => (d ? fmtShort.format(d) : "–");
export const formatDateLong = (d: Date | null | undefined) => (d ? fmtLong.format(d) : "–");
export const formatDay = (d: Date) => fmtDay.format(d);

export function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setUTCDate(r.getUTCDate() + days);
  return r;
}

export const daysBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86_400_000);

/** Awal & akhir (eksklusif) bulan tertentu. month: 1–12. */
export function monthRange(year: number, month: number) {
  return { start: new Date(Date.UTC(year, month - 1, 1)), end: new Date(Date.UTC(year, month, 1)) };
}

/** Periode gaji mingguan yang memuat tanggal `d`, mulai hari `weekStart` (0 = Minggu). */
export function payrollWeek(d: Date, weekStart: number) {
  const diff = (d.getUTCDay() - weekStart + 7) % 7;
  const start = addDays(d, -diff);
  return { start, end: addDays(start, 6) };
}

/** Nomor minggu ISO, untuk kode gaji GAJI-2026-W48. */
export function isoWeek(d: Date): { year: number; week: number } {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return { year: t.getUTCFullYear(), week: Math.ceil(((t.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7) };
}

/** Ambil ?bulan=&tahun= dari URL, default bulan berjalan. */
export function readMonthParams(sp: Record<string, string | string[] | undefined>) {
  const now = today();
  const num = (v: unknown, fallback: number) => {
    const n = Number(typeof v === "string" ? v : NaN);
    return Number.isInteger(n) ? n : fallback;
  };
  const month = Math.min(12, Math.max(1, num(sp.bulan, now.getUTCMonth() + 1)));
  const year = Math.min(2100, Math.max(2000, num(sp.tahun, now.getUTCFullYear())));
  return { month, year };
}
