import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { requireUser } from "@/lib/dal";
import { CURRENT_PHASE } from "@/lib/nav";

const PHASES = [
  { n: 0, title: "Setup", detail: "Login, menu, pengaturan perusahaan, daftar pilihan" },
  { n: 1, title: "Master Data", detail: "Pelanggan, supplier, karyawan, produk, aset, bahan baku" },
  { n: 2, title: "Proyek & HPP", detail: "List & detail proyek, tarif jahit, HPP" },
  { n: 3, title: "Produksi", detail: "Cutting, laporan kerja harian, absensi" },
  { n: 4, title: "Gudang & Pembelian", detail: "Stok bahan baku, pembelian bahan" },
  { n: 5, title: "Pengiriman & Penagihan", detail: "Surat jalan, invoice, pembayaran" },
  { n: 6, title: "Gaji & Keuangan", detail: "Gaji mingguan, OPEX, arus kas, anggaran" },
  { n: 7, title: "Retur, Dashboard & Migrasi", detail: "Retur, dashboard, import Excel lama" },
];

export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  const user = await requireUser();
  const { akses } = await searchParams;

  return (
    <>
      <PageHeader title={`Halo, ${user.name}`} description="Dashboard omzet & produksi tersedia di Fase 7." />

      {akses === "ditolak" && (
        <Alert variant="destructive" className="mb-6">
          <AlertDescription>Anda tidak punya akses ke halaman tersebut.</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Progres pembangunan aplikasi</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="divide-y">
            {PHASES.map((p) => (
              <li key={p.n} className="flex items-start justify-between gap-4 py-2.5">
                <div>
                  <div className="text-sm font-medium">
                    Fase {p.n} · {p.title}
                  </div>
                  <div className="text-xs text-muted-foreground">{p.detail}</div>
                </div>
                {p.n <= CURRENT_PHASE ? (
                  <Badge>Selesai</Badge>
                ) : p.n === CURRENT_PHASE + 1 ? (
                  <Badge variant="secondary">Berikutnya</Badge>
                ) : (
                  <Badge variant="outline">Belum</Badge>
                )}
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </>
  );
}
