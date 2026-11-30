import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/dal";
import { toInputDate } from "@/lib/dates";
import { getSettings } from "@/lib/settings";
import { SettingsForm, type SettingsValues } from "./settings-form";

export const metadata: Metadata = { title: "Info Perusahaan" };

export default async function SettingsPage() {
  await requireRole("OWNER", "ADMIN");
  const s = await getSettings();

  const initial: SettingsValues = {
    companyName: s.companyName,
    address: s.address ?? "",
    district: s.district ?? "",
    phone: s.phone ?? "",
    email: s.email ?? "",
    ownerName: s.ownerName ?? "",
    bankName: s.bankName ?? "",
    bankAccountName: s.bankAccountName ?? "",
    bankAccountNumber: s.bankAccountNumber ?? "",
    invoiceTerms: s.invoiceTerms ?? "",
    openingCashBalance: String(s.openingCashBalance),
    openingCashDate: toInputDate(s.openingCashDate),
    payrollWeekStart: String(s.payrollWeekStart),
    payrollPayDay: String(s.payrollPayDay),
    logo: s.logo ?? "",
  };

  return (
    <>
      <PageHeader
        title="Info Perusahaan"
        description="Dipakai di kop Invoice, Surat Jalan, dan Slip Gaji, serta untuk aturan gaji mingguan."
      />
      <SettingsForm initial={initial} />
    </>
  );
}
