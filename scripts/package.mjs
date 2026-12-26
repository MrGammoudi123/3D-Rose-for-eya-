// Builds the two download ZIPs into deliverables/ :  npm run build && node scripts/package.mjs
import { execSync } from "child_process";
import { mkdirSync, rmSync, readFileSync, writeFileSync, readdirSync, existsSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, "deliverables");
mkdirSync(out, { recursive: true });
const run = (cmd, cwd = root) => execSync(cmd, { cwd, stdio: "inherit" });
rmSync(path.join(out, "garden-source.zip"), { force: true });
rmSync(path.join(out, "garden-static-site.zip"), { force: true });
const items = ["src", "tests", "scripts", "docs", "index.html", "package.json", "package-lock.json", "tsconfig.json", "vite.config.ts", "README.md"].filter((f) => existsSync(path.join(root, f)));
run(`zip -qr deliverables/garden-source.zip ${items.join(" ")}`);
run("zip -qr ../deliverables/garden-static-site.zip index.html", path.join(root, "dist"));
run("ls -la deliverables");
