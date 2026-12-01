// Fase 5: pengiriman & penagihan. Data fiktif.
import { fillDialog, launch, loginAs, makeRunner, rowOf, submitDialog } from "./lib.mjs";

const [base, email, password] = process.argv.slice(2);
const { check, finish } = makeRunner();
const browser = await launch();

try {
  const page = await loginAs(browser, base, email, password);

  // Proyek B (pelanggan sama) untuk invoice gabungan: 78 pcs × 30.000
  await page.goto(`${base}/proyek/baru`);
  await page.selectOption("#p-customerId", { label: "Brand Contoh" });
  await page.fill("#p-entryDate", "2026-09-01");
  await page.selectOption("#p-status", "PRODUKSI");
  await page.fill("#p-sewingRate", "12000");
  await page.fill("[aria-label='Nama item baris 1']", "Beta Navy");
  await page.selectOption("[aria-label='Kain baris 1']", "Twill");
  await page.selectOption("[aria-label='Warna baris 1']", "Navy");
  await page.selectOption("[aria-label='Size baris 1']", "M");
  await page.fill("[aria-label='Qty baris 1']", "78");
  await page.fill("[aria-label='Harga baris 1']", "30000");
  await page.click("text=Buat proyek");
  await page.waitForURL(/\/proyek\/(?!baru$)[a-z0-9]+$/);
  const codeB = (await page.textContent("h1")).split("/")[0];

  // DP proyek A
  await page.goto(`${base}/proyek`);
  await page.locator("tr", { hasText: "Alpha Hitam" }).first().locator("a").click();
  await page.waitForURL(/\/proyek\/(?!baru$)[a-z0-9]+$/);
  const urlA = page.url();
  const codeA = (await page.textContent("h1")).split("/")[0];
  await page.getByRole("button", { name: "Catat DP" }).click();
  await fillDialog(page, { amount: "500000" });
  await submitDialog(page, "Pembayaran dicatat.");
  check("DP proyek tercatat", (await page.textContent("main")).includes("500.000"));

  // Surat jalan gabungan 2 proyek
  await page.goto(`${base}/surat-jalan/baru`);
  await page.selectOption("[aria-label=Pelanggan]", { label: "Brand Contoh" });
  await page.getByText("Qty kirim").first().waitFor();
  await page.fill(`[aria-label='Qty kirim ${codeA} Alpha Hitam · Toyobo · Hitam · S']`, "30");
  await page.locator("tr", { hasText: codeA }).filter({ hasText: "Alpha Hitam · Toyobo · Hitam · M" }).getByText("Semua").click();
  await page.locator("tr", { hasText: codeB }).filter({ hasText: "Beta Navy · Twill · Navy · M" }).getByText("Semua").click();
  check("total kirim 30 + 32 + 78 = 140", (await page.textContent("main form")).includes("140"));
  await page.fill("#sj-driver", "Driver Contoh");
  await page.click("text=Buat surat jalan");
  await page.waitForURL(/\/surat-jalan\/(?!baru$)[a-z0-9]+$/);
  const sjCode = await page.textContent("h1");
  check("nomor SJ format HUBB/SJ/MM/YY/0001", /^HUBB\/SJ\/\d{2}\/\d{2}\/\d{4}$/.test(sjCode), sjCode);
  const sjUrl = page.url();

  // Konfirmasi diterima: S diterima 28, reject 1
  await page.click("text=Konfirmasi diterima");
  await page.fill("[aria-label='Diterima Alpha Hitam · Toyobo · Hitam · S']", "28");
  await page.fill("[aria-label='Reject Alpha Hitam · Toyobo · Hitam · S']", "1");
  await submitDialog(page, "Penerimaan barang dicatat.");
  const sj = await page.textContent("main");
  check("status Diterima + selisih −2 + lead time", sj.includes("Diterima") && sj.includes("-2") && sj.includes("lead time 0 hari"));

  // Cetak SJ
  const sjPrint = await page.context().newPage();
  await sjPrint.goto(sjUrl.replace("/surat-jalan/", "/cetak/surat-jalan/"));
  const sjTitle = await sjPrint.title();
  check("judul cetak SJ = nama file lama (Surat Jalan - HUBB_SJ_…)", sjTitle.startsWith("Surat Jalan - HUBB_SJ_"), sjTitle);
  const sjBody = await sjPrint.textContent("body");
  check("cetak SJ: PO No kedua proyek, total 140, tanda tangan", sjBody.includes(codeA) && sjBody.includes(codeB) && sjBody.includes("140") && sjBody.includes("Penerima"));
  await sjPrint.close();

  // Invoice gabungan: 140 × 30.000 = 4.200.000, DP 500.000 → 3.700.000
  await page.goto(`${base}/invoice/baru`);
  await page.selectOption("[aria-label=Pelanggan]", { label: "Brand Contoh" });
  await page.getByText("Item yang ditagih").waitFor();
  const formText = await page.textContent("main form");
  check("invoice: qty default = sudah dikirim (subtotal 4.200.000)", formText.includes("4.200.000"));
  check("invoice: DP 500.000 dipotong → total 3.700.000", formText.includes("3.700.000"));
  await page.fill("#iv-due", "2026-12-04");
  await page.click("text=Buat draft invoice");
  await page.waitForURL(/\/invoice\/(?!baru$)[a-z0-9]+$/);
  const invCode = await page.textContent("h1");
  check("nomor invoice format HUBB/INV/MM/YYYY/0001", /^HUBB\/INV\/\d{2}\/\d{4}\/\d{4}$/.test(invCode), invCode);
  const invUrl = page.url();
  check("draft belum bisa dibayar", (await page.getByRole("button", { name: "Catat pembayaran" }).count()) === 0);

  await page.getByRole("button", { name: "Terbitkan" }).click();
  await page.getByText("diterbitkan dan dikunci").waitFor();
  await page.getByRole("button", { name: "Catat pembayaran" }).waitFor();

  await page.getByRole("button", { name: "Catat pembayaran" }).click();
  await fillDialog(page, { type: "TERMIN", amount: "1000000" });
  await submitDialog(page, "Pembayaran dicatat.");
  const afterTermin = await page.textContent("main");
  check("status Dibayar sebagian, sisa 2.700.000", afterTermin.includes("Dibayar sebagian") && afterTermin.includes("2.700.000"));

  await page.getByRole("button", { name: "Catat pembayaran" }).click();
  await fillDialog(page, { amount: "5000000" });
  await page.click("[role=dialog] button[type=submit]");
  await page.getByText(/Melebihi sisa tagihan/).first().waitFor();
  check("pembayaran melebihi sisa ditolak", true);
  await fillDialog(page, { amount: "2700000" });
  await submitDialog(page, "Pembayaran dicatat.");
  check("lunas", (await page.textContent("main")).includes("Lunas"));

  // Cetak invoice
  const pr = await page.context().newPage();
  await pr.goto(invUrl.replace("/invoice/", "/cetak/invoice/"));
  const prTitle = await pr.title();
  check("judul cetak invoice = nama file lama (Invoice - HUBB-INV-…)", prTitle.startsWith("Invoice - HUBB-INV-"), prTitle);
  const prBody = await pr.textContent("body");
  check("cetak invoice: subtotal, DP, total, stempel LUNAS, T&C", prBody.includes("4.200.000") && prBody.includes("500.000") && prBody.includes("3.700.000") && prBody.includes("LUNAS") && prBody.includes("Pelunasan wajib"));
  await pr.close();

  // DP yang sudah dipotong tidak bisa dihapus
  await page.goto(`${base}/pembayaran?bulan=${new Date().getMonth() + 1}&tahun=${new Date().getFullYear()}`);
  await rowOf(page, "DP").first().getByText("Hapus").click();
  await page.getByText("DP ini sudah dipotong di invoice").waitFor();
  check("DP yang sudah dipotong di invoice tidak bisa dihapus", true);
  check("total pemasukan bulan ini 4.200.000", (await page.textContent("main")).includes("4.200.000"));

  await page.goto(urlA);
  const a = await page.textContent("main");
  check("proyek A: dikirim 62, ditagih 62 pcs", a.includes("Dikirim 62") && a.includes("Ditagih 62 pcs"));

  check("tidak ada error JavaScript", page.errors.length === 0, page.errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  finish();
}
