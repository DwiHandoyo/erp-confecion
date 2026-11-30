import { Badge } from "@/components/ui/badge";
import { PROJECT_STATUS_LABEL } from "@/lib/labels";

const PROJECT_VARIANT: Record<keyof typeof PROJECT_STATUS_LABEL, "default" | "secondary" | "outline"> = {
  NEGOSIASI: "outline",
  WAITING_LIST: "outline",
  PRODUKSI: "default",
  SELESAI: "secondary",
  DIKIRIM: "secondary",
};

export function ProjectStatusBadge({ status }: { status: keyof typeof PROJECT_STATUS_LABEL }) {
  return <Badge variant={PROJECT_VARIANT[status]}>{PROJECT_STATUS_LABEL[status]}</Badge>;
}
