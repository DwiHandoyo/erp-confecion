import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { LOOKUP_GROUPS, findLookupGroup } from "@/lib/lookups";
import { cn } from "@/lib/utils";
import { AddLookupForm, EditLookupDialog, ToggleLookupButton } from "./lookup-forms";

export const metadata: Metadata = { title: "Daftar Pilihan" };

export default async function LookupsPage({ searchParams }: PageProps<"/master/daftar-pilihan">) {
  await requireRole("OWNER", "ADMIN");
  const { grup } = await searchParams;
  const group = findLookupGroup(typeof grup === "string" ? grup : undefined) ?? LOOKUP_GROUPS[0];

  const [items, counts] = await Promise.all([
    db.lookup.findMany({ where: { group: group.key }, orderBy: [{ sortOrder: "asc" }, { value: "asc" }] }),
    db.lookup.groupBy({ by: ["group"], where: { active: true }, _count: true }),
  ]);
  const countOf = (key: string) => counts.find((c) => c.group === key)?._count ?? 0;

  return (
    <>
      <PageHeader
        title="Daftar Pilihan"
        description="Pilihan yang muncul di form (kain, warna, size, kategori biaya, dll). Nilai awal diambil dari dropdown di Excel lama."
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {LOOKUP_GROUPS.map((g) => (
          <Link
            key={g.key}
            href={`?grup=${g.slug}`}
            className={cn(
              "rounded-full border px-3 py-1 text-sm hover:bg-accent",
              g.key === group.key && "border-primary bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            {g.label} <span className="opacity-70">({countOf(g.key)})</span>
          </Link>
        ))}
      </div>

      <Card className="gap-0 py-0">
        <div className="border-b p-4">
          <AddLookupForm group={group.key} label={group.label} />
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{group.label}</TableHead>
              <TableHead className="w-24">Urutan</TableHead>
              <TableHead className="w-28">Status</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 && (
              <TableRow>
                <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                  Belum ada pilihan.
                </TableCell>
              </TableRow>
            )}
            {items.map((item) => (
              <TableRow key={item.id} className={cn(!item.active && "text-muted-foreground")}>
                <TableCell className="font-medium">{item.value}</TableCell>
                <TableCell>{item.sortOrder}</TableCell>
                <TableCell>
                  {item.active ? <Badge variant="secondary">Aktif</Badge> : <Badge variant="outline">Nonaktif</Badge>}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-1">
                    <EditLookupDialog item={{ id: item.id, value: item.value, sortOrder: item.sortOrder }} />
                    <ToggleLookupButton id={item.id} active={item.active} />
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
