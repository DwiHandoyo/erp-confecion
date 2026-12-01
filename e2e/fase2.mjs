// Fase 2: proyek & HPP. Data fiktif: 72 pcs × Rp30.000, tarif jahit Rp12.000, kancing 600 × Rp40.
import { fillDialog, launch, loginAs, makeRunner, submitDialog } from "./lib.mjs";

const [base, email, password] = process.argv.slice(2);
const { check, finish } = makeRunner();
const browser = await launch();

try {
  const page = await loginAs(browser, base, email, password);

  await page.goto(`${base}/proyek/baru`);
  await page.selectOption("#p-customerId", { label: "Brand Contoh" });
  await page.fill("#p-pic", "Rina");
  await page.fill("#p-entryDate", "2026-09-01");
  await page.fill("#p-deadline", "2026-09-08");
  await page.selectOption("#p-status", "PRODUKSI");
  await page.fill("#p-sewingRate", "12000");
  await page.selectOption("[aria-label='Produk baris 1']", { label: "Kemeja Contoh" });
  check("pilih produk mengisi nama & harga otomatis", (await page.inputValue("[aria-label='Harga baris 1']")) === "30000");
  await page.fill("[aria-label='Nama item baris 1']", "Alpha Hitam");
  await page.selectOption("[aria-label='Kain baris 1']", "Toyobo");
  await page.selectOption("[aria-label='Warna baris 1']", "Hitam");
  await page.selectOption("[aria-label='Size baris 1']", "S");
  await page.fill("[aria-label='Qty baris 1']", "40");
  await page.click("[aria-label='Duplikat baris 1']");
  await page.selectOption("[aria-label='Size baris 2']", "M");
  await page.fill("[aria-label='Qty baris 2']", "32");
  check("duplikat baris & total omset di form (72 × 30.000)", (await page.textContent("main form")).includes("2.160.000"));
  await page.click("text=Buat proyek");
  await page.waitForURL(/\/proyek\/(?!baru$)[a-z0-9]+$/);
  const title = await page.textContent("h1");
  check("nomor proyek format HUBB-0001/IX/26/0001", /^HUBB-\d{4}\/IX\/26\/\d{4}$/.test(title), title);
  const projectUrl = page.url();

  const stats = await page.textContent("main");
  check("omset 2.160.000", stats.includes("2.160.000"));
  check("HPP estimasi upah = 72 × 12.000 = 864.000", stats.includes("864.000"));

  await page.click("text=Tambah biaya");
  await fillDialog(page, { category: "OTHER", description: "Kancing", qty: "600", unitPrice: "40" });
  await submitDialog(page, "Biaya ditambahkan ke HPP.");
  const after = await page.textContent("main");
  check("HPP = 864.000 + 24.000 = 888.000", after.includes("888.000"));
  check("profit = 2.160.000 − 888.000 = 1.272.000", after.includes("1.272.000"));
  check("HPP/pcs = 888.000 / 72 = 12.333", after.includes("12.333"));

  await page.selectOption("[aria-label='Progres Alpha Hitam'] >> nth=0", "JAHIT");
  await page.getByText("Progres item diperbarui.").waitFor();
  check("ubah progres item langsung tersimpan", true);

  // Ubah tarif → riwayat tarif
  await page.click("text=Ubah");
  await page.waitForURL(/\/ubah$/);
  await page.fill("#p-sewingRate", "10000");
  await page.getByText("Tarif jahit berubah").waitFor();
  check("muncul konfirmasi perubahan tarif", true);
  await page.fill("#p-tariffReason", "Kesepakatan baru");
  await page.click("text=Simpan perubahan");
  await page.waitForURL(/disimpan=/);
  const hist = await page.textContent("main");
  check("riwayat tarif tercatat (12.000 → 10.000)", hist.includes("Kesepakatan baru") && hist.includes("10.000"));
  check("HPP ikut tarif baru (72 × 10.000 + 24.000 = 744.000)", hist.includes("744.000"));

  // Validasi qty 0
  await page.goto(`${projectUrl}/ubah`);
  await page.fill("[aria-label='Qty baris 1']", "0");
  await page.$$eval("form", (fs) => fs.forEach((f) => (f.noValidate = true)));
  await page.click("text=Simpan perubahan");
  await page.getByText("Baris 1: Qty minimal 1").first().waitFor();
  check("validasi qty per baris", true);

  await page.goto(`${base}/proyek`);
  check("proyek muncul di list", (await page.textContent("main")).includes("Alpha Hitam"));

  check("tidak ada error JavaScript", page.errors.length === 0, page.errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  finish();
}
