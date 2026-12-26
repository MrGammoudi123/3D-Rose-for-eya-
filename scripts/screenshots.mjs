// Captures the evidence set from the real build:  npm run build && node scripts/screenshots.mjs
import { spawnSync } from "child_process";
import { writeFileSync, mkdirSync } from "fs";
import { fileURLToPath } from "url";
import path from "path";
import os from "os";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const g = "window.__garden";
const sets = [
  ["390x844", "2", [
    ["01-opening", `${g}.advance(9)`],
    ["02-first-rose", `${g}.goto(1,3); ${g}.advance(9)`],
    ["03-macro-letters", `${g}.goto(1,2); ${g}.advance(7)`],
    ["04-chapter", `${g}.goto(5,99); ${g}.advance(9)`],
    ["05-hidden-message", `${g}.goto(3,99); ${g}.advance(5); ${g}.openSecret(); ${g}.advance(6)`],
    ["06-bouquet", `${g}.closeSecret(); ${g}.goto(7,0); ${g}.advance(17)`],
    ["07-unwritten-rose", `${g}.goto(8,0); ${g}.advance(5); ${g}.next(); ${g}.advance(3); ${g}.next(); ${g}.advance(8)`],
    ["08-final-reveal", `${g}.goto(9,0); ${g}.advance(8); ${g}.next(); ${g}.advance(3); ${g}.next(); ${g}.advance(6); ${g}.next(); ${g}.advance(6)`],
    ["09-days-of-light", `${g}.advance(14); ${g}.explore(); ${g}.advance(12)`],
  ]],
  ["1366x768", "1", [["10-desktop-final", `${g}.goto(9,99); ${g}.advance(12)`]]],
];
const out = path.join(root, "deliverables", "screenshots");
mkdirSync(out, { recursive: true });
for (const [size, dpr, plan] of sets) {
  const file = path.join(os.tmpdir(), `plan-${size}.json`);
  writeFileSync(file, JSON.stringify(plan));
  spawnSync("node", [path.join(root, "scripts/shot.mjs"), out, size, file, "", dpr], { stdio: "inherit" });
}
