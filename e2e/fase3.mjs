// Fase 3: produksi (cutting, laporan kerja, absensi). Data fiktif.
import { fillDialog, launch, loginAs, makeRunner, rowOf, submitDialog } from "./lib.mjs";

const [base, email, password] = process.argv.slice(2);
const { check, finish } = makeRunner();
const browser = await launch();

try {
  const page = await loginAs(browser, base, email, password);

  // Proyek dari fase 2 (Alpha Hitam, tarif 10.000)
  await page.goto(`${base}/proyek`);
  await page.locator("tr", { hasText: "Alpha Hitam" }).first().locator("a").click();
  await page.waitForURL(/\/proyek\/(?!baru$)[a-z0-9]+$/);
  const projectUrl = page.url();
  const code = (await page.textContent("h1")).split("/")[0];

  // Cutting
  await page.goto(`${base}/produksi/cutting?bulan=9&tahun=2026`);
  await page.click("text=Catat cutting");
  const itemS = page.locator("[role=dialog] select[name=projectItemId] option", { hasText: `${code} · Alpha Hitam · Toyobo/Hitam/S` });
  const itemSValue = await itemS.getAttribute("value");
  await fillDialog(page, { date: "2026-09-02", qty: "39", projectItemId: itemSValue });
  await submitDialog(page, "Hasil cutting dicatat.");
  const cutRow = await rowOf(page, "Toyobo/Hitam/S").first().textContent();
  check("cutting: selisih −1 (39 dari PO 40)", cutRow.includes("-1"), cutRow);

  // Laporan kerja: tarif otomatis dari proyek
  await page.goto(`${base}/produksi/laporan-kerja?minggu=2026-09-02`);
  await page.click("text=Catat hasil kerja");
  await page.selectOption("#w-employeeId", { label: "Penjahit A · Penjahit Borongan" });
  await page.selectOption("#w-projectItemId", itemSValue);
  check("tarif terisi otomatis dari tarif proyek (10.000)", (await page.inputValue("#w-rate")) === "10000");
  await page.fill("#w-date", "2026-09-02");
  await page.fill("#w-qty", "18");
  check("total upah dihitung di form (18 × 10.000)", (await page.textContent("[role=dialog]")).includes("180.000"));
  await submitDialog(page, "Laporan kerja dicatat.");
  check("laporan kerja tercatat di minggu tersebut", (await rowOf(page, "Penjahit A").first().textContent()).includes("180.000"));

  // Make up tanpa proyek, tarif manual
  await page.click("text=Catat hasil kerja");
  await page.selectOption("#w-employeeId", { label: "Penjahit A · Penjahit Borongan" });
  await page.selectOption("#w-workType", "Make up");
  await page.fill("#w-date", "2026-09-03");
  await page.fill("#w-qty", "300");
  await page.fill("#w-rate", "1500");
  await submitDialog(page, "Laporan kerja dicatat.");
  check("rekap mingguan per karyawan (180.000 + 450.000 = 630.000)", (await page.textContent("main")).includes("630.000"));

  // Ubah tarif proyek → laporan yang belum dibayar ikut berubah
  await page.goto(`${projectUrl}/ubah`);
  await page.fill("#p-sewingRate", "11000");
  await page.fill("#p-tariffReason", "Uji sinkron");
  await page.click("text=Simpan perubahan");
  await page.waitForURL(/disimpan=tarif-1/);
  check("1 laporan kerja belum dibayar ikut diperbarui", (await page.textContent("main")).includes("1 laporan kerja"));
  // HPP: item S 18×11.000 + sisa 22×11.000 = 440.000; item M 32×11.000 = 352.000; kancing 24.000 → 816.000
  check("HPP sinkron dengan laporan kerja (816.000)", (await page.textContent("main")).includes("816.000"));
  check("qty produksi item S = 18", (await rowOf(page, "Toyobo").first().textContent()).includes("18"));

  await page.goto(`${base}/produksi/laporan-kerja?minggu=2026-09-02`);
  check("laporan kerja memakai tarif baru (198.000)", (await rowOf(page, "Toyobo/Hitam/S").first().textContent()).includes("198.000"));

  // Absensi harian
  await page.goto(`${base}/produksi/absensi?tanggal=2026-09-02`);
  await page.fill("[aria-label='Lembur Karyawan Harian B']", "2");
  await page.fill("[aria-label='Uang makan Karyawan Harian B']", "15000");
  await page.click("text=Simpan absensi");
  await page.getByText("Absensi 2026-09-02 disimpan.").waitFor();
  await page.reload();
  check("absensi tersimpan (lembur 2 jam)", (await page.inputValue("[aria-label='Lembur Karyawan Harian B']")) === "2");
  const recap = await rowOf(page, "Karyawan Harian B").last().textContent();
  check("rekap mingguan absensi", recap.includes("15.000"), recap);

  check("tidak ada error JavaScript", page.errors.length === 0, page.errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  finish();
}
