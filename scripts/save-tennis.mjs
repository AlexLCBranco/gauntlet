// Makes the Tennis Slate's test copy of TennisKit (GT-156): its kit and two days, in e2e/fixtures/tenniskit/.
//
//   node scripts/save-tennis.mjs
//
// That folder is in .gitignore: this repo is public and tenniskit is private, so nothing of it is committed here. Without
// it the Tennis Slate's tests are skipped and say so. Built from tenniskit's committed main in a throwaway clone (its own
// folder, TENNISKIT_DIR, may hold another session's half-done work and is only read).

import { execSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import path from "node:path";

const from = process.env.TENNISKIT_DIR || path.join(homedir(), "tenniskit");
const out = path.resolve(import.meta.dirname, "../e2e/fixtures/tenniskit");
const dir = mkdtempSync(path.join(tmpdir(), "save-tennis-"));
const run = (cmd) => execSync(cmd, { cwd: dir, stdio: ["ignore", "ignore", "inherit"], windowsHide: true });
try {
  run(`git clone -q --branch main "${from}" .`);
  run("npm ci --no-audit --no-fund");
  run("npm run build");
  mkdirSync(out, { recursive: true });
  writeFileSync(
    path.join(dir, "save.ts"),
    `import { writeFileSync } from "node:fs";
import { daysFrom } from "./src/server/days.ts";
const d = daysFrom("data");
const out = ${JSON.stringify(out + path.sep)};
writeFileSync(out + "days.json", d.span() + "\\n");
for (const day of ["2025-01-07", "2025-12-24"]) writeFileSync(out + day + ".json", d.slate(day) + "\\n");
`,
  );
  run("npx tsx save.ts");
  const kit = JSON.parse(readFileSync(path.join(dir, "dist-kit/manifest.json"), "utf8"));
  copyFileSync(path.join(dir, "dist-kit", path.basename(kit.js)), path.join(out, "kit.js.txt"));
  copyFileSync(path.join(dir, "dist-kit", path.basename(kit.css)), path.join(out, "kit.css"));
  console.log(`saved TennisKit ${kit.version} in ${out}`);
} finally {
  rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
