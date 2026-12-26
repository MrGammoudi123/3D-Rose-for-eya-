// Screenshot helper: node scripts/shot.mjs <outDir> <WxH> <plan.json> [query]
import { chromium } from "playwright";
import { fileURLToPath } from "url";
import { readFileSync } from "fs";
import path from "path";
const [out, size, plan, query = "", dpr = "1"] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(dpr) });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errors.push(m.text().slice(0, 600)));
await page.goto(`file://${root}/dist/index.html?manual&q=high${query}`);
await page.waitForFunction(() => window.__garden, null, { timeout: 60000 });
for (const [name, code] of JSON.parse(readFileSync(plan, "utf8"))) {
  const t = Date.now();
  await page.evaluate(code);
  await page.waitForTimeout(450);
  await page.evaluate(() => window.__garden.step(0.001));
  if (name) await page.screenshot({ path: `${out}/${name}.png` });
  console.log(name, ((Date.now() - t) / 1000).toFixed(1) + "s", await page.evaluate(() => JSON.stringify(window.__garden.metrics())));
}
console.log("errors:", errors);
await browser.close();
