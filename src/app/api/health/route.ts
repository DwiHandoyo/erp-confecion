import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Dipakai health check Render: sehat bila aplikasi jalan dan database bisa dihubungi. */
export async function GET() {
  try {
    await db.$queryRaw`SELECT 1`;
    return Response.json({ status: "ok" });
  } catch {
    return Response.json({ status: "error", database: "unreachable" }, { status: 503 });
  }
}
