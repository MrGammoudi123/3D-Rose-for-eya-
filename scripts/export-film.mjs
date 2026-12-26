// Deterministic 1080×1920 / 30 fps export of the cinematic cut.
//   npm run build && node scripts/export-film.mjs [out.mp4]
//   options: --res=1080 (canvas width; 720 is ~2.5× faster, upscaled to 1080×1920)
//            --from=0 --to=15 --video-only   one segment, no sound
//            --audio-only                    soundtrack only (out.wav)
// Needs Playwright's Chromium and an ffmpeg with libx264 (FFMPEG=/path/to/ffmpeg).
import { chromium } from "playwright";
import { spawn, spawnSync } from "child_process";
import { writeFileSync, unlinkSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith("--")).map((a) => [...a.slice(2).split("="), "1"].slice(0, 2)));
const out = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "eya-garden-vertical.mp4";
const ffmpeg = process.env.FFMPEG ?? "ffmpeg";
const FPS = 30;
const width = Number(args.width ?? 540);
const height = Math.round((width * 16) / 9);

const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: Number(args.res ?? 1080) / width });
page.on("pageerror", (e) => console.error("page error:", e.message));
await page.goto(`file://${root}/dist/index.html?film&manual${args.res ? "&msaa=0" : ""}`);
await page.waitForFunction(() => window.__garden, null, { timeout: 120000 });
const cdp = await page.context().newCDPSession(page);
const duration = await page.evaluate(() => window.__garden.filmDuration);
const first = Math.round(Number(args.from ?? 0) * FPS);
const last = Math.round(Math.min(duration, Number(args.to ?? duration)) * FPS);
console.log(`film ${duration.toFixed(1)}s, frames ${first}..${last}`);

const video = args["video-only"] ? out : out.replace(/\.mp4$/, ".video.mp4");
if (args["audio-only"]) {
  // run the whole timeline without drawing so that every sound cue is recorded
  await page.evaluate((n) => { for (let i = 0; i < n; i++) window.__garden.step(1 / 30, false); }, Math.round(duration * FPS));
} else {
  const enc = spawn(ffmpeg, ["-v", "error", "-y", "-f", "image2pipe", "-framerate", String(FPS), "-i", "-", "-vf", "scale=1080:1920:flags=lanczos", "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", video], { stdio: ["pipe", "inherit", "inherit"] });

  if (first > 0) await page.evaluate((n) => { for (let i = 0; i < n; i++) window.__garden.step(1 / 30, false); }, first);
  const started = Date.now();
  for (let f = first; f < last; f++) {
    await page.evaluate(() => window.__garden.step(1 / 30));
    const shot = await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: 93 });
    if (!enc.stdin.write(Buffer.from(shot.data, "base64"))) await new Promise((r) => enc.stdin.once("drain", r));
    if ((f - first) % 150 === 0) console.log(`frame ${f}/${last}  ${((Date.now() - started) / 1000).toFixed(0)}s`);
  }
  enc.stdin.end();
  await new Promise((r) => enc.on("close", r));
}
if (args["video-only"]) {
  await browser.close();
  process.exit(0);
}

console.log("rendering the soundtrack…");
const wav64 = await page.evaluate(async () => {
  const buf = await window.__garden.renderFilmAudio();
  const n = buf.length, data = new DataView(new ArrayBuffer(44 + n * 4));
  const str = (o, s) => [...s].forEach((c, i) => data.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF"); data.setUint32(4, 36 + n * 4, true); str(8, "WAVEfmt "); data.setUint32(16, 16, true);
  data.setUint16(20, 1, true); data.setUint16(22, 2, true); data.setUint32(24, buf.sampleRate, true);
  data.setUint32(28, buf.sampleRate * 4, true); data.setUint16(32, 4, true); data.setUint16(34, 16, true);
  str(36, "data"); data.setUint32(40, n * 4, true);
  const ch = [buf.getChannelData(0), buf.getChannelData(1)];
  for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) data.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, ch[c][i])) * 32767, true);
  const bytes = new Uint8Array(data.buffer);
  let s = "";
  for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return btoa(s);
});
const wav = out.replace(/\.mp4$/, ".wav");
writeFileSync(wav, Buffer.from(wav64, "base64"));
await browser.close();
if (args["audio-only"]) process.exit(0);
spawnSync(ffmpeg, ["-v", "error", "-y", "-i", video, "-ss", String(first / FPS), "-i", wav, "-c:v", "copy", "-af", "loudnorm=I=-17:TP=-1.5:LRA=11", "-ar", "44100", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], { stdio: "inherit" });
unlinkSync(video);
unlinkSync(wav);
console.log("done:", out);
