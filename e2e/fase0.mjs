// Fase 0: login, pengaturan, pengguna, daftar pilihan. Dijalankan lewat e2e/run.mjs.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";

const [base, ownerEmail, ownerPassword] = process.argv.slice(2);
const shots = fileURLToPath(new URL("./screenshots", import.meta.url));
fs.mkdirSync(shots, { recursive: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
};
const stamp = Date.now().toString(36);

const browser = await chromium.launch({ channel: process.env.E2E_BROWSER ?? "chrome", headless: true });

async function login(page, email, password) {
  await page.goto(`${base}/login`);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
}

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  // 1. Belum login → diarahkan ke /login
  await page.goto(`${base}/pengaturan`);
  check("redirect ke /login bila belum login", page.url().endsWith("/login"));

  // 2. Password salah
  await login(page, ownerEmail, "password-salah-123");
  await page.waitForSelector("text=Email atau password salah.");
  check("password salah ditolak", page.url().endsWith("/login"));

  // 3. Login owner
  await login(page, ownerEmail, ownerPassword);
  await page.waitForURL(`${base}/`);
  check("login owner berhasil", (await page.textContent("h1")) === "Dashboard");
  await page.screenshot({ path: `${shots}/1-dashboard.png`, fullPage: true });

  // 4. Pengaturan: validasi error, lalu simpan
  await page.goto(`${base}/pengaturan`);
  await page.fill("#companyName", "");
  await page.fill("#phone", "0857 0000 0000");
  await page.$$eval("form", (forms) => forms.forEach((f) => (f.noValidate = true)));
  await page.click("text=Simpan pengaturan");
  await page.waitForSelector("text=Wajib diisi");
  check("validasi: nama perusahaan wajib", true);
  check("isian lain tidak hilang setelah gagal validasi", (await page.inputValue("#phone")) === "0857 0000 0000");

  await page.fill("#companyName", "Hubb Konveksi");
  await page.fill("#address", "Alamat uji");
  await page.fill("#openingCashBalance", "12345000");
  await page.selectOption("#payrollPayDay", "6");
  await page.click("text=Simpan pengaturan");
  await page.waitForSelector("text=Pengaturan disimpan.");
  await page.reload();
  check(
    "pengaturan tersimpan setelah reload",
    (await page.inputValue("#address")) === "Alamat uji" && (await page.inputValue("#openingCashBalance")) === "12345000",
  );

  // Logo: unggah PNG kecil
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
    "base64",
  );
  await page.setInputFiles("input[type=file]", { name: "logo.png", mimeType: "image/png", buffer: png });
  await page.waitForSelector("img[alt=Logo]");
  await page.click("text=Simpan pengaturan");
  await page.waitForSelector("text=Pengaturan disimpan.", { state: "attached" });
  await page.reload();
  check("logo tersimpan", (await page.$("img[alt=Logo]")) !== null);
  // Kembalikan alamat agar tidak meninggalkan data uji
  await page.fill("#address", "");
  await page.click("text=Hapus");
  await page.click("text=Simpan pengaturan");
  await page.waitForTimeout(800);

  // 5. Pengguna: tambah admin & produksi
  await page.goto(`${base}/pengaturan/pengguna`);
  const addUser = async (name, email, role) => {
    await page.click("text=Tambah pengguna");
    await page.fill("[role=dialog] #name", name);
    await page.fill("[role=dialog] #email", email);
    await page.selectOption("[role=dialog] #role", role);
    await page.fill("[role=dialog] #password", "rahasia-uji-123");
    await page.click("[role=dialog] button[type=submit]");
    await page.waitForSelector("text=Pengguna ditambahkan.");
    await page.waitForSelector("[role=dialog]", { state: "detached" });
  };
  const adminEmail = `admin-${stamp}@uji.local`;
  const prodEmail = `produksi-${stamp}@uji.local`;
  await addUser("Admin Uji", adminEmail, "ADMIN");
  await addUser("Produksi Uji", prodEmail, "PRODUKSI");
  check("tambah pengguna admin & produksi", (await page.locator(`text=${prodEmail}`).count()) === 1);

  // Email duplikat ditolak
  await page.click("text=Tambah pengguna");
  await page.fill("[role=dialog] #name", "Duplikat");
  await page.fill("[role=dialog] #email", adminEmail);
  await page.fill("[role=dialog] #password", "rahasia-uji-123");
  await page.click("[role=dialog] button[type=submit]");
  await page.waitForSelector("text=Email sudah dipakai pengguna lain");
  check("email duplikat ditolak", true);
  await page.keyboard.press("Escape");

  // Akun sendiri: role & status terkunci
  const selfRow = page.locator("tr", { hasText: "(Anda)" });
  await selfRow.locator("text=Ubah").click();
  check("role akun sendiri tidak bisa diubah", await page.locator("[role=dialog] #role").isDisabled());
  await page.keyboard.press("Escape");

  // 6. Daftar pilihan
  await page.goto(`${base}/master/daftar-pilihan?grup=warna`);
  check("daftar pilihan warna dari seed", (await page.locator("td", { hasText: /^Navy$/ }).count()) === 1);
  const warna = `Uji ${stamp}`;
  await page.fill("input[name=value]", warna);
  await page.click("button:has-text('Tambah')");
  await page.waitForSelector(`td:has-text("${warna}")`);
  check("tambah pilihan", true);
  await page.fill("input[name=value]", "Navy");
  await page.click("button:has-text('Tambah')");
  await page.waitForSelector("text=Sudah ada di daftar");
  check("pilihan duplikat ditolak", true);
  const row = page.locator("tr", { hasText: warna });
  await row.locator("text=Nonaktifkan").click();
  await row.locator("text=Nonaktif").first().waitFor();
  check("nonaktifkan pilihan", (await row.locator("button", { hasText: "Aktifkan" }).count()) === 1);
  await page.screenshot({ path: `${shots}/2-daftar-pilihan.png`, fullPage: true });

  // 7. Login sebagai produksi: menu & akses dibatasi
  const prodCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const prod = await prodCtx.newPage();
  await login(prod, prodEmail, "rahasia-uji-123");
  await prod.waitForURL(`${base}/`);
  await prod.goto(`${base}/pengaturan`);
  check("produksi tidak bisa buka Pengaturan", prod.url().includes("akses=ditolak"));
  await prod.goto(`${base}/pengaturan/pengguna`);
  check("produksi tidak bisa buka Pengguna", prod.url().includes("akses=ditolak"));
  await prod.click("button[aria-label='Buka menu']");
  await prod.waitForSelector("[role=dialog]");
  check("menu mobile terbuka", true);
  check("menu Pengaturan tersembunyi untuk produksi", (await prod.locator("[role=dialog]").getByText("Info Perusahaan").count()) === 0 &&
    (await prod.locator("[role=dialog]").getByText("List Proyek").count()) === 1);
  await prod.screenshot({ path: `${shots}/3-mobile-produksi.png` });

  // 8. Owner menonaktifkan pengguna produksi → sesi produksi langsung tidak berlaku
  await page.goto(`${base}/pengaturan/pengguna`);
  await page.locator("tr", { hasText: prodEmail }).locator("text=Ubah").click();
  await page.selectOption("[role=dialog] #active", "false");
  await page.click("[role=dialog] button[type=submit]");
  await page.waitForSelector("text=Pengguna diperbarui.");
  await prod.goto(`${base}/`);
  check("pengguna nonaktif langsung keluar", prod.url().endsWith("/login"));

  // 9. Logout
  await page.click("button[aria-label=Keluar]");
  await page.waitForURL(`${base}/login`);
  await page.goto(`${base}/`);
  check("logout menghapus sesi", page.url().endsWith("/login"));

  check("tidak ada error JavaScript di halaman", errors.length === 0, errors.join(" | "));
} catch (e) {
  check("skenario selesai tanpa exception", false, e.message.split("\n")[0]);
} finally {
  await browser.close();
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\n${results.length - failed}/${results.length} lolos`);
  process.exitCode = failed ? 1 : 0;
}
