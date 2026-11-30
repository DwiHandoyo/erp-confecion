import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/page-header";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/dal";
import { ROLE_LABEL } from "@/lib/format";
import { UserDialog } from "./user-dialog";

export const metadata: Metadata = { title: "Pengguna" };

export default async function UsersPage() {
  const me = await requireRole("OWNER");
  const users = await db.user.findMany({
    orderBy: [{ active: "desc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, active: true },
  });

  return (
    <>
      <PageHeader
        title="Pengguna"
        description="Owner: semua akses. Admin: semua kecuali kelola pengguna. Produksi: proyek, produksi, gudang, pengiriman."
        actions={<UserDialog />}
      />
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-0" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {users.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">
                  {u.name}
                  {u.id === me.id && <span className="ml-2 text-xs text-muted-foreground">(Anda)</span>}
                </TableCell>
                <TableCell>{u.email}</TableCell>
                <TableCell>{ROLE_LABEL[u.role]}</TableCell>
                <TableCell>
                  {u.active ? <Badge variant="secondary">Aktif</Badge> : <Badge variant="outline">Nonaktif</Badge>}
                </TableCell>
                <TableCell>
                  <UserDialog user={u} isSelf={u.id === me.id} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </>
  );
}
