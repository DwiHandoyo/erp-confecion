import "server-only";
import { customerOptions, lookupOptions, productOptions } from "@/lib/options";

export async function projectFormOptions(current: { fabric?: string | null; color?: string | null; size?: string | null }[] = []) {
  const [customers, products, fabrics, colors, sizes] = await Promise.all([
    customerOptions(),
    productOptions(),
    lookupOptions(
      "KAIN",
      current.map((i) => i.fabric),
    ),
    lookupOptions(
      "WARNA",
      current.map((i) => i.color),
    ),
    lookupOptions(
      "SIZE",
      current.map((i) => i.size),
    ),
  ]);
  return { customers, products, fabrics, colors, sizes };
}
