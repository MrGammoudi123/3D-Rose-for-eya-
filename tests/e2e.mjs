// End-to-end checks against the production build.
//   npm run build && node tests/e2e.mjs [chromium|webkit]
import { chromium, webkit } from "playwright";
import { fileURLToPath } from "url";
import { writeFileSync, mkdirSync, statSync } from "fs";
import path from "path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const URL_ = `file://${root}/dist/index.html`;
const engine = process.argv[2] ?? "chromium";
const shots = path.join(root, "deliverables", "screenshots");
mkdirSync(shots, { recursive: true });
const results = [];
const metrics = {};
const ok = (name, pass, detail = "") => {
  results.push({ name, pass: !!pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"}  ${name}  ${detail}`);
};

const browser = await (engine === "webkit" ? webkit : chromium).launch(
  engine === "webkit" ? {} : { args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] },
);

const errors = [];
const external = [];
async function open(query = "?manual&q=medium", opts = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(`${query}: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`${query}: ${m.text().slice(0, 300)}`));
  page.on("request", (r) => !/^(file|data|blob):/.test(r.url()) && external.push(r.url()));
  await page.goto(URL_ + query);
  if (!query.includes("fallback")) await page.waitForFunction(() => window.__garden, null, { timeout: 90000 });
  return { context, page };
}
const adv = (page, s) => page.evaluate((s) => window.__garden.advance(s, 15), s);
const state = (page) => page.evaluate(() => window.__garden.state());
const texts = (page) => page.evaluate(() => [...document.querySelectorAll(".zone:not(.closing) .line")].map((e) => e.getAttribute("aria-label")));
const clipped = (page) =>
  page.evaluate(() => {
    const lines = [...document.querySelectorAll(".zone:not(.closing) .line:not(.sr), .zone:not(.closing) .counter")];
    const boxes = lines.map((e) => [e.textContent.slice(0, 20), e.getBoundingClientRect()]);
    const out = boxes.filter(([, r]) => r.left < 0 || r.right > innerWidth + 0.5 || r.top < 0 || r.bottom > innerHeight + 0.5).map(([t]) => "off-screen:" + t);
    const buttons = [...document.querySelectorAll(".bottom button:not(.dots button), .top button")].map((e) => [e.textContent.trim().slice(0, 18), e.getBoundingClientRect()]);
    for (const [t, r] of boxes)
      for (const [b, q] of buttons) if (r.left < q.right && r.right > q.left && r.top < q.bottom - 4 && r.bottom > q.top + 4) out.push(`overlap:${t}/${b}`);
    return out;
  });

/* 1. the whole journey with real clicks, on a small phone */
async function journey(size) {
  const { context, page } = await open("?manual&q=low", { viewport: size });
  const seen = new Set();
  const layout = new Set();
  await adv(page, 3);
  ok(`[${size.width}] first letter scene loads`, (await state(page)).scene === 0);
  for (let i = 0; i < 60; i++) {
    await adv(page, 9);
    // let the CSS entrance animation of buttons finish before measuring
    await page.waitForTimeout(1500);
    (await texts(page)).forEach((t) => seen.add(t));
    (await clipped(page)).forEach((c) => layout.add(c));
    const s = await state(page);
    if (s.atEnd || s.scene === 9) if (await page.getByRole("button", { name: "Ektachef el jnina" }).count()) break;
    const cta = page.locator(".bottom .cta").first();
    if (await cta.count()) await cta.click({ force: true });
  }
  const L = ["7abbit na3mellek 7aja b yeddi.", "Bdet 7keyetna.", "Ama ena n7ebhom barcha.", "W nal9a rou7i netbassem ena zeda.", "N7eb juste na7ki m3ak chwaya.", "3la hekka 9olt, 5alli nekteblek jnina kemla.", "Ki nkoun m3ak enti, ywalliw 3andhom ma3na e5er.", "Mazelt ma ktebthech.", "Eya, n7ebek.", "Iheb ♡ Eya", "01 · 06 · 2026", "Men Iheb, lik enti."];
  const missing = L.filter((l) => !seen.has(l));
  ok(`[${size.width}] every chapter message and the finale appear`, missing.length === 0, missing.join(" | "));
  ok(`[${size.width}] no clipped text or text/button overlap`, layout.size === 0, [...layout].slice(0, 6).join(" ; "));
  await adv(page, 40);
  ok(`[${size.width}] finale stays on screen`, (await state(page)).scene === 9 && (await texts(page)).includes("Eya, n7ebek."));
  const counter = await page.locator(".counter-value").textContent();
  const days = Math.floor((Date.now() - Date.parse("2026-06-01T00:00:00+01:00")) / 86400000);
  ok(`[${size.width}] live counter matches Africa/Tunis reference`, counter.startsWith(String(days)), `shows "${counter}", expected ${days} days`);
  const lights = await page.evaluate(() => [window.__garden.days.count, window.__garden.days.show]);
  ok(`[${size.width}] one light per day appears`, lights[0] === days + 1 && lights[1] > 0.5, `${lights[0]} lights`);
  const roses = await page.evaluate(() => window.__garden.roses.map((r) => [r.glyphCount, +r.assemble.toFixed(2), +r.bloom.toFixed(2)]));
  ok(`[${size.width}] six roses and one unfinished bud exist`, roses.length === 7 && roses.every((r) => r[0] > 500) && roses[6][2] < 0.4, JSON.stringify(roses));

  /* replay: no growth in GPU resources */
  const before = await page.evaluate(() => window.__garden.metrics());
  for (let k = 0; k < 3; k++) {
    await page.evaluate(() => {
      const g = window.__garden;
      g.replay();
      for (let s = 0; s < g.story.length; s++) {
        g.goto(s, 99);
        g.advance(4, 10);
      }
    });
  }
  await page.evaluate(() => {
    window.__garden.goto(9, 99);
    window.__garden.advance(12, 10);
  });
  const after = await page.evaluate(() => window.__garden.metrics());
  ok(`[${size.width}] replay x3 does not leak geometries/textures`, after.geometries <= before.geometries + 2 && after.textures <= before.textures, `geometries ${before.geometries}→${after.geometries}, textures ${before.textures}→${after.textures}`);
  await context.close();
}

/* 2. live interaction */
async function interaction() {
  const { context, page } = await open("?q=low", { viewport: { width: 390, height: 700 }, hasTouch: true });
  await page.waitForSelector(".invite", { timeout: 90000 }).catch(() => {});
  await page.evaluate(() => {
    const g = window.__garden;
    g.goto(0, 3);
    g.advance(2);
  });
  await page.locator(".invite").click({ force: true });
  await page.waitForTimeout(800);
  const audio = await page.evaluate(() => [window.__garden.sound, window.__garden.score?.ctx.state]);
  ok("sound starts from the invitation tap", audio[0] && audio[1] === "running", JSON.stringify(audio));
  await page.getByRole("button", { name: "sound" }).click();
  ok("sound can be muted", (await state(page)).sound === false);
  await page.getByRole("button", { name: "sound" }).click();
  ok("sound can be re-enabled", (await state(page)).sound === true);

  await page.evaluate(() => {
    const g = window.__garden;
    g.goto(3, 99);
    g.advance(9);
  });
  const head = await page.evaluate(() => {
    const g = window.__garden;
    const v = g.roses[2].head.position.clone().project(g.camera);
    return { x: ((v.x + 1) / 2) * innerWidth, y: ((1 - v.y) / 2) * innerHeight };
  });
  await page.mouse.move(head.x, head.y);
  await page.mouse.down();
  await page.waitForTimeout(2600);
  await page.mouse.up();
  ok("press and hold on a rose opens its secret", (await state(page)).secret === "open");
  await page.getByRole("button", { name: "Rajja3 el 7rouf" }).click({ force: true });
  await page.waitForTimeout(500);
  ok("secret closes again", (await state(page)).secret !== "open");
  await page.locator(".sirr").click({ force: true });
  ok("accessible button opens the secret without long-press", (await state(page)).secret === "open");
  await page.keyboard.press("Escape");
  await page.evaluate(() => window.__garden.closeSecret());

  await page.getByRole("button", { name: "khalliha temchi" }).click({ force: true });
  await page.getByRole("button", { name: "pause" }).click({ force: true });
  const t0 = await page.evaluate(() => window.__garden.beatTime);
  await page.waitForTimeout(900);
  const t1 = await page.evaluate(() => window.__garden.beatTime);
  ok("guided mode can be paused", t0 === t1);
  await page.getByRole("button", { name: "resume" }).click({ force: true });
  await page.waitForTimeout(900);
  ok("guided mode resumes", (await page.evaluate(() => window.__garden.beatTime)) !== t1);

  await page.evaluate(() => {
    const g = window.__garden;
    g.goto(9, 99);
    g.advance(8);
    g.explore();
    g.advance(4);
  });
  await page.mouse.move(60, 400);
  await page.mouse.down();
  await page.mouse.move(250, 430, { steps: 6 });
  await page.mouse.up();
  ok("drag orbits the bouquet", Math.abs(await page.evaluate(() => window.__garden.director.user.az)) > 0.2);
  await page.mouse.wheel(0, -500);
  await page.waitForTimeout(200);
  ok("scroll zooms in", (await page.evaluate(() => window.__garden.director.user.zoom)) < 0.9);
  if (engine === "chromium") {
    const cdp = await context.newCDPSession(page);
    const touch = (type, d) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x: 195 - d, y: 350, id: 1 }, { x: 195 + d, y: 350, id: 2 }] });
    const z0 = await page.evaluate(() => window.__garden.director.user.zoom);
    await touch("touchStart", 120);
    await touch("touchMove", 90);
    await touch("touchMove", 60);
    await touch("touchEnd", 0);
    await page.waitForTimeout(300);
    const z1 = await page.evaluate(() => window.__garden.director.user.zoom);
    ok("two-finger pinch zooms", z1 > z0, `${z0.toFixed(2)} → ${z1.toFixed(2)}`);
  }
  await page.evaluate(() => {
    const g = window.__garden;
    g.director.resetUser();
    g.focusRose(1);
    g.advance(4);
  });
  ok("a discovered chapter can be reopened from the bouquet", (await texts(page)).includes("Famma 7ajet sghar fik…"));
  await page.evaluate(() => window.__garden.returnToGarden());

  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(800);
  const land = await page.evaluate(() => [window.__garden.res.x, window.__garden.res.y]);
  ok("orientation change resizes the scene", land[0] === 844 && land[1] === 390, JSON.stringify(land));
  await page.setViewportSize({ width: 390, height: 844 });

  const hidden = (v) =>
    page.evaluate((v) => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => v });
      document.dispatchEvent(new Event("visibilitychange"));
    }, v);
  await hidden(true);
  await page.waitForTimeout(600);
  const s1 = await page.evaluate(() => [window.__garden.time, window.__garden.score.ctx.state]);
  await page.waitForTimeout(600);
  const s2 = await page.evaluate(() => window.__garden.time);
  await hidden(false);
  await page.waitForTimeout(900);
  const s3 = await page.evaluate(() => [window.__garden.time, window.__garden.score.ctx.state]);
  ok("hidden tab suspends animation and audio, then resumes", s1[0] === s2 && s1[1] === "suspended" && s3[0] > s2 && s3[1] === "running", JSON.stringify([s1, s2, s3]));
  await context.close();
}

/* 3. performance figures per quality tier (software renderer: not a device benchmark) */
async function performance_() {
  for (const tier of ["low", "medium", "high"]) {
    const { context, page } = await open(`?q=${tier}`);
    await page.evaluate(() => {
      window.__garden.goto(2, 99);
      window.__garden.advance(8, 10);
    });
    await page.waitForTimeout(5000);
    const chapter = await page.evaluate(() => window.__garden.metrics());
    await page.evaluate(() => {
      window.__garden.goto(9, 99);
      window.__garden.advance(10, 10);
    });
    await page.waitForTimeout(5000);
    metrics[tier] = { chapter, finale: await page.evaluate(() => window.__garden.metrics()) };
    await page.screenshot({ path: path.join(shots, `quality-${tier}.png`) });
    await context.close();
  }
  ok("all quality tiers render", Object.values(metrics).every((m) => m.finale.drawCalls > 20));
}

/* 4. accessibility & fallback */
async function accessibility() {
  const a = await open("?manual&q=low", { reducedMotion: "reduce" });
  await a.page.evaluate(() => {
    window.__garden.goto(2, 99);
    window.__garden.advance(8);
  });
  ok("reduced-motion preference is honoured", (await state(a.page)).reduced && (await texts(a.page)).length > 0);
  await a.context.close();
  const b = await open("?fallback");
  await b.page.waitForSelector(".fallback canvas");
  let pages = 1;
  const all = [];
  for (let i = 0; i < 8; i++) {
    all.push(await b.page.locator(".fallback section").textContent());
    await b.page.locator(".fallback .cta").click({ force: true });
    pages++;
  }
  all.push(await b.page.locator(".fallback section").textContent());
  ok("2D fallback tells the whole story", all.join(" ").includes("Eya, n7ebek.") && all.join(" ").includes("Mazelt ma ktebthech."), `${pages} pages`);
  await b.page.screenshot({ path: path.join(shots, "fallback.png") });
  await b.context.close();
}

/* WebKit smoke test */
async function smoke() {
  const { context, page } = await open("?manual&q=medium", { viewport: { width: 390, height: 844 } });
  await page.evaluate(() => window.__garden.advance(9, 15));
  await page.screenshot({ path: path.join(shots, "webkit-opening.png") });
  for (let s = 1; s <= 9; s++)
    await page.evaluate((s) => {
      window.__garden.goto(s, 99);
      window.__garden.advance(9, 10);
    }, s);
  await page.waitForTimeout(500);
  await page.evaluate(() => window.__garden.step(0.001));
  await page.screenshot({ path: path.join(shots, "webkit-finale.png") });
  ok("webkit: all scenes run to the finale", (await state(page)).scene === 9 && (await texts(page)).includes("Eya, n7ebek."));
  await context.close();
}

try {
  if (engine === "webkit") {
    await smoke();
    await accessibility();
  } else {
    await journey({ width: 320, height: 568 });
    await journey({ width: 390, height: 844 });
    await interaction();
    await performance_();
    await accessibility();
  }
} catch (e) {
  ok("test run completed", false, e.message.slice(0, 600));
}
ok("no uncaught application errors", errors.length === 0, errors.slice(0, 4).join(" | "));
ok("no network requests (fully self-contained)", external.length === 0, external.slice(0, 3).join(" "));
const bytes = statSync(path.join(root, "dist/index.html")).size;
writeFileSync(path.join(root, "docs", `results-${engine}.json`), JSON.stringify({ engine, version: browser.version(), date: new Date().toISOString(), buildBytes: bytes, results, metrics }, null, 2));
console.log(`\n${results.filter((r) => r.pass).length}/${results.length} passed`);
await browser.close();
process.exit(results.every((r) => r.pass) ? 0 : 1);
