// Vercel builds without the folders .vercelignore lists (e2e, test-results, …), and its build type-checks every file
// in src/, tests included. So no file in src/ may import from one of those folders: the build would fail there
// while passing here and on GitHub (it did: GT-35's unit test read ESPN answers saved under e2e/fixtures/).
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const root = path.resolve(import.meta.dirname, "..");
const ignored = readFileSync(path.join(root, ".vercelignore"), "utf8")
  .split(/\r?\n/)
  .map((l) => l.trim().replace(/^\/|\/$/g, ""))
  .filter((l) => l && !l.startsWith("#") && l !== "node_modules");

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const p = path.join(dir, name);
    if (statSync(p).isDirectory()) yield* files(p);
    else if (/\.(ts|tsx|mts|js|mjs|css)$/.test(name)) yield p;
  }
}

test("no file in src/ imports from a folder Vercel's build leaves out", () => {
  const bad = [];
  for (const f of files(path.join(root, "src"))) {
    const text = readFileSync(f, "utf8");
    for (const m of text.matchAll(/(?:from|import)\s*\(?\s*["']([^"']+)["']/g)) {
      const spec = m[1];
      // `?raw` and the like: the type check takes them as plain strings, never opening the file
      if (!spec.startsWith(".") || spec.includes("?")) continue;
      const rel = path.relative(root, path.resolve(path.dirname(f), spec)).split(path.sep);
      if (ignored.includes(rel[0])) bad.push(`${path.relative(root, f)} imports ${spec}`);
    }
  }
  assert.deepEqual(bad, []);
});
