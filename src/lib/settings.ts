import "server-only";
import { db } from "./db";

/** Pengaturan perusahaan (selalu ada; dibuat otomatis bila belum). */
export async function getSettings() {
  return db.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}
