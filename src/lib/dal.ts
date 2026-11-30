import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { SESSION_COOKIE, verifySessionToken } from "./session-token";

export type CurrentUser = { id: string; name: string; email: string; role: Role };

/**
 * Pengguna yang sedang login, dicek ulang ke database setiap request
 * (pengguna yang dinonaktifkan langsung kehilangan akses walau cookie masih berlaku).
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true, active: true },
  });
  if (!user || !user.active) return null;
  return { id: user.id, name: user.name, email: user.email, role: user.role };
});

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** Wajib dipanggil di setiap halaman DAN server action yang dibatasi per role. */
export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) redirect("/?akses=ditolak");
  return user;
}
