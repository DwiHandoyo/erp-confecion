import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { invoiceInclude, invoiceTotals } from "@/lib/billing";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDateLong } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { CompanyBlock } from "../../../company-header";
import { PrintToolbar } from "../../../print-toolbar";

/** Judul halaman = nama file PDF, mengikuti pola lama "Invoice - HUBB-INV-10-2025-0001". */
export async function generateMetadata({ params }: PageProps<"/cetak/invoice/[id]">): Promise<Metadata> {
  const { id } = await params;
  const inv = await db.invoice.findUnique({ where: { id }, select: { code: true } });
  return { title: { absolute: inv ? `Invoice - ${inv.code.replaceAll("/", "-")}` : "Invoice" } };
}

const label = { fontSize: 10.5, letterSpacing: "0.05em", textTransform: "uppercase" as const, color: "#666", fontWeight: 600 };

export default async function PrintInvoicePage({ params }: PageProps<"/cetak/invoice/[id]">) {
  await requireRole("OWNER", "ADMIN");
  const { id } = await params;
  const [inv, s] = await Promise.all([db.invoice.findUnique({ where: { id }, include: invoiceInclude }), getSettings()]);
  if (!inv) notFound();
  const t = invoiceTotals(inv);

  return (
    <>
      <PrintToolbar hint={inv.status === "DRAFT" ? "Ini masih DRAFT. Terbitkan invoice sebelum dikirim ke pelanggan." : undefined} />
      <div className="sheet">
        {inv.status === "DRAFT" && <div className="stamp" style={{ color: "#6b7280" }}>DRAFT</div>}
        {inv.status === "TERBIT" && t.status === "LUNAS" && <div className="stamp" style={{ color: "#15803d" }}>LUNAS</div>}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", borderBottom: "2px solid #111", paddingBottom: 12 }}>
          <CompanyBlock s={s} />
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: 4 }}>INVOICE</div>
            <div style={{ fontWeight: 600 }}>{inv.code}</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, margin: "16px 0" }}>
          <div>
            <div style={label}>Kepada</div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{inv.customer.name}</div>
            {inv.customer.pic && <div>u.p. {inv.customer.pic}</div>}
            {inv.customer.address && <div style={{ whiteSpace: "pre-line" }}>{inv.customer.address}</div>}
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={label}>Tanggal</div>
            <div>{formatDateLong(inv.date)}</div>
            <div style={{ ...label, marginTop: 6 }}>Jatuh tempo</div>
            <div>{inv.dueDate ? formatDateLong(inv.dueDate) : "–"}</div>
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginBottom: 16 }}>
          <div>
            <div style={label}>Kontak</div>
            {s.phone && <div>📞 {s.phone}</div>}
            {s.email && <div>📩 {s.email}</div>}
            {s.address && <div>🏠 {[s.address, s.district].filter(Boolean).join(", ")}</div>}
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={label}>Metode pembayaran</div>
            <div>Transfer Bank</div>
            {s.bankName && <div style={{ fontWeight: 600 }}>{s.bankName}</div>}
            {s.bankAccountNumber && <div>A/C No: {s.bankAccountNumber}</div>}
            {s.bankAccountName && <div>A/C Holder: {s.bankAccountName}</div>}
          </div>
        </div>

        <table className="doc-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>No</th>
              <th>Item & Deskripsi</th>
              <th className="num">Qty</th>
              <th className="num">Harga Satuan</th>
              <th className="num">Subtotal</th>
            </tr>
          </thead>
          <tbody>
            {inv.items.map((i, idx) => (
              <tr key={i.id}>
                <td>{idx + 1}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{i.projectItem.name}</div>
                  <div style={{ color: "#555" }}>
                    {[i.projectItem.fabric, i.projectItem.size, i.projectItem.color].filter(Boolean).join(" - ")}
                    {inv.projects.length > 1 && ` · ${i.projectItem.project.code.split("/")[0]}`}
                  </div>
                </td>
                <td className="num">{i.qty}</td>
                <td className="num">{formatRupiah(i.unitPrice)}</td>
                <td className="num">{formatRupiah(i.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: 24, marginTop: 16 }}>
          <div>
            {inv.notes && (
              <>
                <div style={label}>Catatan</div>
                <p style={{ whiteSpace: "pre-line", marginBottom: 12 }}>{inv.notes}</p>
              </>
            )}
            {s.invoiceTerms && (
              <>
                <div style={label}>Terms & Conditions</div>
                <p style={{ whiteSpace: "pre-line", fontSize: 10.5, color: "#444" }}>{s.invoiceTerms}</p>
              </>
            )}
          </div>
          <div>
            <table style={{ width: "100%" }}>
              <tbody>
                <tr>
                  <td>Subtotal</td>
                  <td className="num" style={{ textAlign: "right" }}>{formatRupiah(t.subtotal)}</td>
                </tr>
                <tr>
                  <td>DP</td>
                  <td style={{ textAlign: "right" }}>− {formatRupiah(t.dp)}</td>
                </tr>
                <tr>
                  <td>Cashback</td>
                  <td style={{ textAlign: "right" }}>− {formatRupiah(inv.cashback)}</td>
                </tr>
                <tr style={{ fontSize: 15, fontWeight: 800 }}>
                  <td style={{ borderTop: "2px solid #111", paddingTop: 6 }}>Total</td>
                  <td style={{ borderTop: "2px solid #111", paddingTop: 6, textAlign: "right" }}>{formatRupiah(t.total)}</td>
                </tr>
                {t.paid > 0 && (
                  <>
                    <tr>
                      <td>Sudah dibayar</td>
                      <td style={{ textAlign: "right" }}>− {formatRupiah(t.paid)}</td>
                    </tr>
                    <tr style={{ fontWeight: 700 }}>
                      <td>Sisa tagihan</td>
                      <td style={{ textAlign: "right" }}>{formatRupiah(Math.max(t.remaining, 0))}</td>
                    </tr>
                  </>
                )}
              </tbody>
            </table>
            <div style={{ marginTop: 32, textAlign: "center" }}>
              <div>Bandung, {formatDateLong(inv.date)}</div>
              <div>Hormat Kami</div>
              <div style={{ height: 64 }} />
              <div style={{ fontWeight: 700 }}>{s.companyName}</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
