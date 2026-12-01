// Fase 4: gudang & pembelian. Data fiktif.
import { fillDialog, launch, loginAs, makeRunner, rowOf, submitDialog } from "./lib.mjs";

const [base, email, password] = process.argv.slice(2);
const { check, finish } = makeRunner();
const browser = await launch();

try {
  const page = await loginAs(browser, base, email, password);

  await page.goto(`${base}/gudang/stok`);
  await page.click("text=Tambah bahan");
  await fillDialog(page, { name: "Kain Twill Navy Uji", category: "Kain", unit: "meter", openingStock: "10", minStock: "20" });
  await submitDialog(page, "Bahan ditambahkan.");
  await page.click("text=Tambah bahan");
  await fillDialog(page, { name: "Kancing Uji", category: "Kancing", unit: "pcs", openingStock: "0", minStock: "100" });
  await submitDialog(page, "Bahan ditambahkan.");
  check("bahan dengan stok ≤ minimum berstatus Menipis", (await rowOf(page, "Kain Twill Navy Uji").textContent()).includes("Menipis"));
  check("bahan tanpa stok berstatus Habis", (await rowOf(page, "Kancing Uji").textContent()).includes("Habis"));

  // Pembelian 2 barang: 50 m × 30.000 + 1000 pcs × 40
  await page.goto(`${base}/gudang/pembelian/baru`);
  await page.selectOption("#pb-supplier", { label: "Toko Kain Contoh · Kain" });
  await page.selectOption("[aria-label='Bahan baris 1']", { label: "Kain Twill Navy Uji (meter)" });
  await page.fill("[aria-label='Jumlah baris 1']", "50");
  await page.fill("[aria-label='Harga baris 1']", "30000");
  await page.click("text=Tambah barang");
  await page.selectOption("[aria-label='Bahan baris 2']", { label: "Kancing Uji (pcs)" });
  await page.fill("[aria-label='Jumlah baris 2']", "1000");
  await page.fill("[aria-label='Harga baris 2']", "40");
  check("total pembelian di form 1.540.000", (await page.textContent("main form")).includes("1.540.000"));
  await page.click("text=Simpan pembelian");
  await page.waitForURL(/\/gudang\/pembelian\/(?!baru$)[a-z0-9]+$/);
  const poCode = await page.textContent("h1");
  check("nomor PO format PO/HUBB-0001/…", /^PO\/HUBB-\d{4}\/[IVX]+\/\d{2}\/\d{4}$/.test(poCode), poCode);

  await page.goto(`${base}/gudang/stok`);
  const twill = await rowOf(page, "Kain Twill Navy Uji").textContent();
  check("stok kain 10 + 50 = 60 meter, status Aman", twill.includes("60 meter") && twill.includes("Aman"), twill);
  check("harga beli terakhir terisi otomatis (30.000)", twill.includes("30.000"));

  // Pemakaian bahan di HPP proyek
  await page.goto(`${base}/proyek`);
  await page.locator("tr", { hasText: "Alpha Hitam" }).first().locator("a").click();
  await page.waitForURL(/\/proyek\/(?!baru$)[a-z0-9]+$/);
  await page.click("text=Tambah biaya");
  await fillDialog(page, { category: "MATERIAL", description: "Kancing dari gudang", qty: "600", unitPrice: "40" });
  await page.selectOption("[role=dialog] select[name=materialId]", { label: "Kancing Uji (pcs)" });
  await submitDialog(page, "Biaya ditambahkan ke HPP.");
  await page.goto(`${base}/gudang/stok`);
  check("pemakaian proyek mengurangi stok (1000 − 600 = 400)", (await rowOf(page, "Kancing Uji").textContent()).includes("400 pcs"));

  // Stok opname
  await page.getByRole("button", { name: "Stok opname" }).click();
  await page.selectOption("[role=dialog] select[name=materialId]", { label: "Kain Twill Navy Uji (stok 60 meter)" });
  await page.fill("[role=dialog] [name=physical]", "58");
  await submitDialog(page, "Stok disesuaikan -2.");
  check("stok opname: selisih −2 → 58 meter", (await rowOf(page, "Kain Twill Navy Uji").textContent()).includes("58 meter"));

  await rowOf(page, "Kain Twill Navy Uji").locator("a").click();
  await page.waitForURL(/\/gudang\/stok\/[a-z0-9]+$/);
  const card = await page.textContent("main");
  check("kartu stok: masuk dari PO, penyesuaian, saldo 58", card.includes(poCode) && card.includes("Penyesuaian") && card.includes("stok sekarang 58"));

  check("tidak ada error JavaScript", page.errors.length === 0, page.errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  finish();
}
