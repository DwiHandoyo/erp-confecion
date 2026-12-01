// Fase 1: master data. Semua nama & angka di uji ini fiktif.
import { fillDialog, launch, loginAs, makeRunner, rowOf, submitDialog } from "./lib.mjs";

const [base, email, password] = process.argv.slice(2);
const { check, finish } = makeRunner();
const browser = await launch();

try {
  const page = await loginAs(browser, base, email, password);

  // Pelanggan
  await page.goto(`${base}/master/pelanggan`);
  await page.click("text=Tambah pelanggan");
  await page.$$eval("form", (fs) => fs.forEach((f) => (f.noValidate = true)));
  await page.click("[role=dialog] button[type=submit]");
  await page.getByText("Wajib diisi").first().waitFor();
  check("pelanggan: nama wajib", true);
  await fillDialog(page, { name: "Brand Contoh", pic: "Rina", phone: "0812" });
  await submitDialog(page, "Pelanggan ditambahkan.");
  check("pelanggan: tambah + kode otomatis CST-", (await rowOf(page, "Brand Contoh").textContent()).includes("CST-"));
  await rowOf(page, "Brand Contoh").getByText("Ubah").click();
  await fillDialog(page, { pic: "Rina Baru" });
  await submitDialog(page, "Pelanggan diperbarui.");
  check("pelanggan: ubah", (await rowOf(page, "Brand Contoh").textContent()).includes("Rina Baru"));
  await rowOf(page, "Brand Contoh").getByText("Nonaktifkan").click();
  await rowOf(page, "Brand Contoh").getByText("Aktifkan").waitFor();
  check("pelanggan: nonaktifkan", true);
  await rowOf(page, "Brand Contoh").getByText("Aktifkan").click();
  await rowOf(page, "Brand Contoh").getByText("Nonaktifkan").waitFor();

  // Supplier
  await page.goto(`${base}/master/supplier`);
  await page.click("text=Tambah supplier");
  await fillDialog(page, { name: "Toko Kain Contoh", category: "Kain", pic: "Budi" });
  await submitDialog(page, "Supplier ditambahkan.");
  check("supplier: tambah dengan jenis barang dari daftar pilihan", (await rowOf(page, "Toko Kain Contoh").textContent()).includes("Kain"));

  // Karyawan
  await page.goto(`${base}/sdm/karyawan`);
  await page.click("text=Tambah karyawan");
  await fillDialog(page, { name: "Penjahit A", position: "Penjahit Borongan", wageType: "BORONGAN" });
  await submitDialog(page, "Karyawan ditambahkan.");
  await page.click("text=Tambah karyawan");
  await fillDialog(page, {
    name: "Karyawan Harian B",
    position: "Finishing",
    wageType: "HARIAN",
    dailyWage: "80000",
    overtimeRate: "12000",
    joinDate: "2026-10-01",
  });
  await submitDialog(page, "Karyawan ditambahkan.");
  const harian = await rowOf(page, "Karyawan Harian B").textContent();
  check("karyawan: harian dengan upah & lembur", harian.includes("Harian") && harian.includes("80.000") && harian.includes("KR-"));

  // Validasi angka negatif
  await page.click("text=Tambah karyawan");
  await fillDialog(page, { name: "Salah", dailyWage: "-5" });
  await page.$$eval("form", (fs) => fs.forEach((f) => (f.noValidate = true)));
  await page.click("[role=dialog] button[type=submit]");
  await page.getByText("Tidak boleh negatif").waitFor();
  check("karyawan: upah negatif ditolak", true);
  await page.keyboard.press("Escape");

  // Produk
  await page.goto(`${base}/master/produk`);
  await page.click("text=Tambah produk");
  await fillDialog(page, { name: "Kemeja Contoh", type: "Kemeja", mainFabric: "Twill", sellPrice: "30000" });
  await submitDialog(page, "Produk ditambahkan.");
  const produk = await rowOf(page, "Kemeja Contoh").textContent();
  check("produk: tambah dengan kode unik PRD-", produk.includes("PRD-") && produk.includes("30.000"));

  // Aset
  await page.goto(`${base}/master/aset`);
  await page.click("text=Tambah aset");
  await fillDialog(page, { name: "Mesin Jahit Contoh", brand: "Merek A", quantity: "3", price: "2000000" });
  await submitDialog(page, "Aset ditambahkan.");
  check("aset: total = jumlah × harga", (await rowOf(page, "Mesin Jahit Contoh").textContent()).includes("6.000.000"));
  await rowOf(page, "Mesin Jahit Contoh").getByText("Hapus").click();
  await rowOf(page, "Mesin Jahit Contoh").waitFor({ state: "detached" });
  check("aset: hapus", true);

  check("tidak ada error JavaScript", page.errors.length === 0, page.errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  finish();
}
