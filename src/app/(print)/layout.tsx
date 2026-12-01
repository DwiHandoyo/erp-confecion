import { requireUser } from "@/lib/dal";
import "./print.css";

/** Halaman cetak (Invoice, Surat Jalan, Slip Gaji): tanpa menu, ukuran A4, dicetak lewat browser → PDF. */
export default async function PrintLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return <div className="print-root">{children}</div>;
}
