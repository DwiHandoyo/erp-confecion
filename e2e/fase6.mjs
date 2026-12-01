// Fase 6: gaji & keuangan. Data fiktif.
import { fillDialog, launch, loginAs, makeRunner, rowOf, submitDialog } from "./lib.mjs";

const [base, email, password] = process.argv.slice(2);
const { check, finish } = makeRunner();
const browser = await launch();
const main = async (p) => (await p.textContent("main")).replaceAll(" ", " ");

try {
  const page = await loginAs(browser, base, email, password);

  // Saldo awal kas di Pengaturan
  await page.goto(`${base}/pengaturan`);
  await page.fill("#openingCashBalance", "50000000");
  await page.fill("#openingCashDate", "2026-09-01");
  await page.click("text=Simpan pengaturan");
  await page.getByText("Pengaturan disimpan.").waitFor();

  // Gaji minggu 2 Sep 2026
  await page.goto(`${base}/sdm/gaji`);
  await page.getByRole("button", { name: "Buat gaji minggu ini" }).click();
  await fillDialog(page, { date: "2026-09-02" });
  await page.click("[role=dialog] button[type=submit]");
  await page.waitForURL(/\/sdm\/gaji\/[a-z0-9]+$/);
  const code = await page.textContent("h1");
  check("kode gaji GAJI-2026-W36", code === "GAJI-2026-W36", code);
  const borongan = await rowOf(page, "Penjahit A").textContent();
  check("borongan = 198.000 + 450.000 = 648.000", borongan.includes("648.000"), borongan);
  const harian = await rowOf(page, "Karyawan Harian B").textContent();
  check("harian = 80.000 + lembur 2×12.000 + makan 15.000 = 119.000", harian.includes("80.000") && harian.includes("24.000") && harian.includes("119.000"), harian);

  // Kasbon
  await rowOf(page, "Penjahit A").getByText("Ubah").click();
  await fillDialog(page, { deduction: "50000", notes: "Kasbon" });
  await submitDialog(page, "Tunjangan/potongan disimpan.");
  check("potongan kasbon → take home pay 598.000", (await rowOf(page, "Penjahit A").textContent()).includes("598.000"));

  await page.getByRole("button", { name: "Hitung ulang" }).click();
  await page.getByText("Gaji dihitung ulang").waitFor();
  check("hitung ulang mempertahankan potongan", (await rowOf(page, "Penjahit A").textContent()).includes("598.000"));

  // Bayar
  await page.getByRole("button", { name: "Tandai dibayar" }).click();
  await fillDialog(page, { payDate: "2026-09-05" });
  await submitDialog(page, "ditandai dibayar");
  const paid = await main(page);
  check("tercatat di Arus Kas: Borongan 598.000, Harian 104.000, Makan 15.000", paid.includes("Gaji Borongan Rp 598.000") && paid.includes("Gaji Harian Rp 104.000") && paid.includes("Uang Makan Rp 15.000"));
  const payrollUrl = page.url();

  await page.goto(`${base}/produksi/laporan-kerja?minggu=2026-09-02`);
  check("laporan kerja berstatus Dibayar & tidak bisa diubah", (await rowOf(page, "Make up").textContent()).includes("Dibayar") && (await rowOf(page, "Make up").getByText("Ubah").count()) === 0);

  // Slip gaji
  const slip = await page.context().newPage();
  await slip.goto(payrollUrl.replace("/sdm/gaji/", "/cetak/slip-gaji/"));
  const slipText = await slip.textContent("body");
  check("slip gaji: rincian Make up, potongan, take home pay 598.000", slipText.includes("Make up") && slipText.includes("598.000") && slipText.includes("Potongan"));
  check("judul slip = Slip Gaji - GAJI-2026-W36", (await slip.title()) === "Slip Gaji - GAJI-2026-W36");
  await slip.close();

  // Biaya operasional manual
  await page.goto(`${base}/keuangan/opex?bulan=9&tahun=2026`);
  await page.getByRole("button", { name: "Catat pengeluaran" }).click();
  await fillDialog(page, { date: "2026-09-10", category: "Biaya Perbaikan", description: "Servis mesin", amount: "290000" });
  await submitDialog(page, "Pengeluaran dicatat.");
  const opex = await main(page);
  check("OPEX: gaji otomatis + manual, total 1.007.000", opex.includes("1.007.000") && opex.includes("Gaji"));
  check("pengeluaran dari gaji tidak bisa diubah di OPEX", (await rowOf(page, "Gaji Borongan GAJI").getByText("Hapus").count()) === 0);

  // Arus kas
  await page.goto(`${base}/keuangan/arus-kas?bulan=9&tahun=2026`);
  const cash = await main(page);
  check("arus kas: saldo awal 50.000.000, keluar 1.007.000, akhir 48.993.000", cash.includes("50.000.000") && cash.includes("1.007.000") && cash.includes("48.993.000"));

  // Anggaran
  await page.goto(`${base}/keuangan/anggaran?bulan=9&tahun=2026`);
  await page.fill("[aria-label='Anggaran Biaya Perbaikan September']", "200000");
  await page.click("text=Simpan anggaran 2026");
  await page.getByText("Anggaran 2026 disimpan.").waitFor();
  await page.reload();
  const bud = (await rowOf(page, "Biaya Perbaikan").first().textContent()).replaceAll(" ", " ");
  check("anggaran vs realisasi: 290.000 dari 200.000 = 145%, sisa −90.000", bud.includes("145%") && bud.includes("-Rp 90.000"), bud);

  // Batalkan & bayar ulang (owner)
  await page.goto(payrollUrl);
  await page.getByRole("button", { name: "Batalkan pembayaran" }).click();
  await page.getByText("Pembayaran dibatalkan").waitFor();
  await page.goto(`${base}/keuangan/arus-kas?bulan=9&tahun=2026`);
  check("batal bayar menghapus pengeluaran gaji dari arus kas (50.000.000 − 290.000)", (await main(page)).includes("49.710.000"));
  await page.goto(payrollUrl);
  await page.getByRole("button", { name: "Tandai dibayar" }).click();
  await fillDialog(page, { payDate: "2026-09-05" });
  await submitDialog(page, "ditandai dibayar");
  check("bayar ulang berhasil", (await main(page)).includes("Dibayar"));

  check("tidak ada error JavaScript", page.errors.length === 0, page.errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  finish();
}
