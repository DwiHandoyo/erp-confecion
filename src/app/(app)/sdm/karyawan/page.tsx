import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ActionButton } from "@/components/action-button";
import { EntityDialog } from "@/components/entity-dialog";
import type { FieldDef } from "@/components/fields";
import { PageHeader } from "@/components/page-header";
import { EmptyRow } from "@/components/stat";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { formatDate, toInputDate } from "@/lib/dates";
import { formatRupiah } from "@/lib/format";
import { WAGE_LABEL, toOptions } from "@/lib/labels";
import { lookupOptions } from "@/lib/options";
import { saveEmployee, toggleEmployee } from "./actions";

export const metadata: Metadata = { title: "Karyawan" };

export default async function EmployeesPage() {
  await requireRole("OWNER", "ADMIN");
  const employees = await db.employee.findMany({ orderBy: [{ active: "desc" }, { code: "asc" }] });
  const positions = await lookupOptions(
    "JABATAN",
    employees.map((e) => e.position),
  );

  const fields: FieldDef[] = [
    { name: "name", label: "Nama karyawan", required: true },
    { name: "position", label: "Jabatan", type: "select", options: positions, emptyOption: "–" },
    { name: "wageType", label: "Sistem gaji", type: "select", options: toOptions(WAGE_LABEL), required: true },
    { name: "joinDate", label: "Tanggal masuk", type: "date" },
    {
      name: "dailyWage",
      label: "Upah harian (Rp)",
      type: "money",
      help: "Untuk karyawan harian. Borongan dibayar per pcs dari laporan kerja.",
    },
    { name: "overtimeRate", label: "Upah lembur per jam (Rp)", type: "money" },
    { name: "phone", label: "Nomor telepon" },
    { name: "bankName", label: "Bank / e-wallet" },
    { name: "bankAccount", label: "Nomor rekening", wide: true },
    { name: "notes", label: "Catatan", type: "textarea", wide: true },
  ];

  return (
    <>
      <PageHeader
        title="Karyawan"
        description="Penjahit borongan dibayar per pcs; karyawan harian dibayar per hari hadir + lembur + uang makan."
        actions={
          <EntityDialog
            title="Tambah karyawan"
            trigger="Tambah karyawan"
            fields={fields}
            values={{ wageType: "BORONGAN" }}
            action={saveEmployee}
          />
        }
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kode</TableHead>
              <TableHead>Nama</TableHead>
              <TableHead>Jabatan</TableHead>
              <TableHead>Sistem gaji</TableHead>
              <TableHead className="text-right">Upah harian</TableHead>
              <TableHead className="text-right">Lembur/jam</TableHead>
              <TableHead>Masuk</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {employees.length === 0 && <EmptyRow colSpan={8}>Belum ada karyawan.</EmptyRow>}
            {employees.map((e) => (
              <TableRow key={e.id} className={e.active ? undefined : "text-muted-foreground"}>
                <TableCell className="font-mono text-xs">{e.code}</TableCell>
                <TableCell className="font-medium">
                  {e.name}
                  {!e.active && (
                    <Badge variant="outline" className="ml-2">
                      Nonaktif
                    </Badge>
                  )}
                </TableCell>
                <TableCell>{e.position ?? "–"}</TableCell>
                <TableCell>{WAGE_LABEL[e.wageType]}</TableCell>
                <TableCell className="text-right tabular-nums">{e.dailyWage ? formatRupiah(e.dailyWage) : "–"}</TableCell>
                <TableCell className="text-right tabular-nums">
                  {e.overtimeRate ? formatRupiah(e.overtimeRate) : "–"}
                </TableCell>
                <TableCell>{formatDate(e.joinDate)}</TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    <EntityDialog
                      title={`Ubah ${e.code}`}
                      trigger="Ubah"
                      triggerVariant="ghost"
                      fields={fields}
                      hidden={{ id: e.id }}
                      values={{
                        name: e.name,
                        position: e.position ?? "",
                        wageType: e.wageType,
                        joinDate: toInputDate(e.joinDate),
                        dailyWage: String(e.dailyWage),
                        overtimeRate: String(e.overtimeRate),
                        phone: e.phone ?? "",
                        bankName: e.bankName ?? "",
                        bankAccount: e.bankAccount ?? "",
                        notes: e.notes ?? "",
                      }}
                      action={saveEmployee}
                    />
                    <ActionButton action={toggleEmployee.bind(null, e.id)}>
                      {e.active ? "Nonaktifkan" : "Aktifkan"}
                    </ActionButton>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
