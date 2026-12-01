import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/dal";
import { formatDateLong } from "@/lib/dates";
import { getSettings } from "@/lib/settings";
import { CompanyBlock } from "../../../company-header";
import { PrintToolbar } from "../../../print-toolbar";

/** Nama file mengikuti pola lama "Surat Jalan - HUBB_SJ_10_25_0001". */
export async function generateMetadata({ params }: PageProps<"/cetak/surat-jalan/[id]">): Promise<Metadata> {
  const { id } = await params;
  const d = await db.delivery.findUnique({ where: { id }, select: { code: true } });
  return { title: { absolute: d ? `Surat Jalan - ${d.code.replaceAll("/", "_")}` : "Surat Jalan" } };
}

export default async function PrintDeliveryPage({ params }: PageProps<"/cetak/surat-jalan/[id]">) {
  await requireUser();
  const { id } = await params;
  const [d, s] = await Promise.all([
    db.delivery.findUnique({
      where: { id },
      include: { customer: true, items: { include: { projectItem: { include: { project: { select: { code: true } } } } } } },
    }),
    getSettings(),
  ]);
  if (!d) notFound();
  const projects = [...new Set(d.items.map((i) => i.projectItem.project.code))];
  const total = d.items.reduce((sum, i) => sum + i.qty, 0);
  const row = { display: "grid", gridTemplateColumns: "120px 12px 1fr" } as const;

  return (
    <>
      <PrintToolbar />
      <div className="sheet">
        <div style={{ borderBottom: "2px solid #111", paddingBottom: 12, display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <CompanyBlock s={s} />
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: 3 }}>SURAT JALAN</div>
        </div>

        <div style={{ margin: "16px 0", display: "grid", gap: 2 }}>
          <div style={row}>
            <span>PO No.</span>:<span>{projects.join(", ")}</span>
          </div>
          <div style={row}>
            <span>To</span>:<span style={{ fontWeight: 700 }}>{d.customer.name}</span>
          </div>
          {d.customer.address && (
            <div style={row}>
              <span>Alamat</span>:<span>{d.customer.address}</span>
            </div>
          )}
          <div style={row}>
            <span>Tanggal Kirim</span>:<span>{formatDateLong(d.date)}</span>
          </div>
          <div style={row}>
            <span>No. Surat Jalan</span>:<span style={{ fontWeight: 700 }}>{d.code}</span>
          </div>
        </div>

        <table className="doc-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>No</th>
              <th>Item</th>
              <th>Kain</th>
              <th>Warna</th>
              <th>Size</th>
              <th className="num">Qty</th>
            </tr>
          </thead>
          <tbody>
            {d.items.map((i, idx) => (
              <tr key={i.id}>
                <td>{idx + 1}</td>
                <td>{i.projectItem.name}</td>
                <td>{i.projectItem.fabric ?? "–"}</td>
                <td>{i.projectItem.color ?? "–"}</td>
                <td>{i.projectItem.size ?? "–"}</td>
                <td className="num">{i.qty}</td>
              </tr>
            ))}
            <tr>
              <td colSpan={5} style={{ fontWeight: 700 }}>
                Total
              </td>
              <td className="num" style={{ fontWeight: 700 }}>
                {total}
              </td>
            </tr>
          </tbody>
        </table>
        {d.notes && <p style={{ marginTop: 12 }}>Keterangan: {d.notes}</p>}

        <p style={{ marginTop: 24, fontStyle: "italic" }}>*Barang telah diterima dengan baik dan sesuai oleh:</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24, marginTop: 12, textAlign: "center" }}>
          {["Pengirim", "Driver", "Penerima"].map((who) => (
            <div key={who}>
              <div>{who},</div>
              <div style={{ height: 72 }} />
              <div style={{ borderTop: "1px solid #111", paddingTop: 4 }}>
                {who === "Pengirim" ? s.companyName : who === "Driver" ? (d.driver ?? "") : ""}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
