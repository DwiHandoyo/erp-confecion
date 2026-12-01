import { chromium } from "playwright-core";

export function makeRunner() {
  const results = [];
  const check = (name, ok, detail = "") => {
    results.push({ name, ok: !!ok });
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  — ${detail}` : ""}`);
  };
  const finish = () => {
    const failed = results.filter((r) => !r.ok).length;
    console.log(`\n${results.length - failed}/${results.length} lolos`);
    process.exitCode = failed ? 1 : 0;
  };
  return { check, finish };
}

export async function launch() {
  return chromium.launch({ channel: process.env.E2E_BROWSER ?? "chrome", headless: true });
}

export async function loginAs(browser, base, email, password, viewport = { width: 1280, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  page.on("dialog", (d) => d.accept());
  await page.goto(`${base}/login`);
  await page.fill("#email", email);
  await page.fill("#password", password);
  await page.click("button[type=submit]");
  await page.waitForURL(`${base}/`);
  return page;
}

/** Isi dialog EntityDialog: fields = { name: value } (select otomatis dideteksi). */
export async function fillDialog(page, fields) {
  for (const [name, value] of Object.entries(fields)) {
    const el = page.locator(`[role=dialog] [name="${name}"]`).first();
    const tag = await el.evaluate((e) => e.tagName);
    if (tag === "SELECT") await el.selectOption(value);
    else await el.fill(value);
  }
}

export async function submitDialog(page, expectText) {
  await page.click("[role=dialog] button[type=submit]");
  await page.getByText(expectText).first().waitFor();
  await page.locator("[role=dialog]").waitFor({ state: "detached" });
}

export const rowOf = (page, text) => page.locator("tr", { hasText: text });
