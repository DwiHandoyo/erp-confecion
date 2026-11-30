import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { requireRole } from "@/lib/dal";
import { todayInput } from "@/lib/dates";
import { projectFormOptions } from "../form-options";
import { ProjectForm } from "../project-form";

export const metadata: Metadata = { title: "Proyek baru" };

export default async function NewProjectPage() {
  await requireRole("OWNER", "ADMIN");
  const options = await projectFormOptions();

  return (
    <>
      <PageHeader title="Proyek baru" description="Nomor proyek dibuat otomatis, mis. HUBB-0006/XII/26/0002." />
      <ProjectForm
        initial={{
          customerId: "",
          pic: "",
          entryDate: todayInput(),
          deadline: "",
          service: "CMT",
          status: "WAITING_LIST",
          sewingRate: "",
          notes: "",
          items: [],
        }}
        {...options}
      />
    </>
  );
}
