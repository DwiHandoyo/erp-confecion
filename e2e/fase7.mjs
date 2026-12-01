// Fase 7: retur & dashboard. Data fiktif (angka dihitung dari fase 1–6).
import { fillDialog, launch, loginAs, makeRunner, rowOf, submitDialog } from "./lib.mjs";

const [base, email, password] = process.argv.slice(2);
const { check, finish } = makeRunner();
const browser = await launch();
const text = async (p, sel = "main") => (await p.textContent(sel)).replaceAll(" ", " ");
const now = new Date();
const thisMonth = `bulan=${now.getMonth() + 1}&tahun=${now.getFullYear()}`;

try {
  const page = await loginAs(browser, base, email, password);

  // Retur dengan biaya & bahan
  await page.goto(`${base}/produksi/retur?${thisMonth}`);
  await page.getByRole("button", { name: "Catat retur" }).click();
  const opt = page.locator("[role=dialog] select[name=projectItemId] option", { hasText: "Alpha Hitam · Toyobo/Hitam/S" });
  await fillDialog(page, { qty: "2", reason: "Jahitan lepas", action: "PERBAIKAN", cost: "6000", projectItemId: await opt.first().getAttribute("value"), materialQty: "10" });
  await page.selectOption("[role=dialog] select[name=materialId]", { label: "Kancing Uji (pcs)" });
  await submitDialog(page, "Retur dicatat.");
  const row = await text(page);
  const returCode = row.match(/RETUR-[IVX]+\/\d{2}\/0001/)?.[0];
  check("retur tercatat dengan kode RETUR-…/0001 & ✓ tercatat", Boolean(returCode) && row.includes("✓ tercatat"), returCode);

  await page.selectOption(`[aria-label='Status ${returCode}']`, "SELESAI");
  await page.getByText("Status retur diperbarui.").waitFor();
  check("status retur bisa diubah langsung", true);

  await rowOf(page, returCode).getByText("Ubah").click();
  await fillDialog(page, { cost: "9000" });
  await submitDialog(page, "Retur diperbarui.");

  await page.goto(`${base}/keuangan/opex?${thisMonth}`);
  const opex = await text(page);
  check("biaya retur otomatis jadi pengeluaran (diperbarui 9.000)", opex.includes(returCode) && opex.includes("9.000") && !opex.includes("Rp 6.000"));

  await page.goto(`${base}/gudang/stok`);
  check("bahan retur mengurangi stok (400 − 10 = 390)", (await rowOf(page, "Kancing Uji").textContent()).includes("390 pcs"));

  // Dashboard September 2026 (accrual)
  await page.goto(`${base}/?bulan=9&tahun=2026`);
  const d = await text(page);
  // Omset A 2.160.000 + B 2.340.000. HPP A: 816.000 + kancing gudang 24.000 = 840.000; B 78×12.000 = 936.000.
  check("omset Sept 4.500.000", d.includes("4.500.000"));
  check("HPP Sept 1.776.000", d.includes("1.776.000"));
  check("laba kotor 2.724.000", d.includes("2.724.000"));
  // OPEX tanpa Gaji Borongan: Harian 104.000 + Makan 15.000 + Perbaikan 290.000 = 409.000
  check("OPEX tanpa gaji borongan = 409.000", d.includes("409.000"));
  check("laba bersih 2.315.000", d.includes("2.315.000"));
  check("deadline lewat ditandai", d.includes("lewat"));
  check("produk terlaris & omset per brand", d.includes("Beta Navy") && d.includes("Brand Contoh"));
  check("tren 6 bulan", d.includes("Tren 6 bulan") && d.includes("Sep 2026"));
  check("piutang 0 (invoice lunas)", d.includes("0 invoice belum lunas"));

  // Cash basis: keluar = gaji 717.000 + servis 290.000
  await page.goto(`${base}/?bulan=9&tahun=2026&basis=kas`);
  const k = await text(page);
  check("cash basis Sept: keluar 1.007.000, bersih −1.007.000", k.includes("1.007.000") && k.includes("-Rp 1.007.000"));

  // Filter brand
  const brandId = await page.locator("select[aria-label='Filter brand'] option", { hasText: "Brand Contoh" }).getAttribute("value");
  await page.goto(`${base}/?bulan=9&tahun=2026&pelanggan=${brandId}`);
  check("filter brand: OPEX tidak per brand", (await text(page)).includes("tidak per brand"));

  // Mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${base}/?bulan=9&tahun=2026`);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check("dashboard tidak melebar di HP", !overflow);

  check("tidak ada error JavaScript", page.errors.length === 0, page.errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  finish();
}
