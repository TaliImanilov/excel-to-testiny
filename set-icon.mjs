// Prepares a pkg "built" base Node binary with our icon baked in, BEFORE pkg
// appends its payload. This is the only reliable way to icon a pkg exe:
//  - Editing the FINAL exe corrupts pkg's hardcoded payload offset.
//  - pkg prefers the "fetched-" base whenever it exists with a matching hash,
//    so we icon a "built-" copy and move the fetched one aside so pkg uses ours
//    (built bases are treated as user-produced and are NOT hash-checked).
import pngToIco from "png-to-ico";
import { writeFileSync, existsSync, readdirSync, copyFileSync, renameSync } from "fs";
import { execFileSync } from "child_process";
import { homedir } from "os";
import { join } from "path";

const PNG = "icon.png";
const ICO = "dist/icon.ico";
const RCEDIT = "node_modules/rcedit/bin/rcedit-x64.exe";

if (!existsSync(PNG)) {
  console.log(`No ${PNG} found — skipping icon embedding.`);
  process.exit(0);
}

// 1) Build a multi-size .ico from the PNG.
writeFileSync(ICO, await pngToIco(PNG));
console.log(`Icon -> ${ICO}`);

const cacheRoot = join(homedir(), ".pkg-cache");
if (!existsSync(cacheRoot)) {
  console.error(`pkg cache not found. Run "npx pkg dist/server.cjs --targets node18-win-x64" once to fetch the base, then rebuild.`);
  process.exit(1);
}

function iconBase(path) {
  execFileSync(RCEDIT, [
    path,
    "--set-icon", ICO,
    "--set-version-string", "ProductName", "Excel to Testiny",
    "--set-version-string", "FileDescription", "Excel to Testiny - test case importer",
    "--set-version-string", "CompanyName", "Orteco",
  ], { stdio: "inherit" });
}

let ready = 0;
for (const verDir of readdirSync(cacheRoot)) {
  const dir = join(cacheRoot, verDir);
  for (const f of readdirSync(dir)) {
    const m = /^fetched-(.*win-x64)$/.exec(f);
    if (!m) continue;
    const builtPath = join(dir, `built-${m[1]}`);
    const fetchedPath = join(dir, f);

    // Make an icon'd "built-" copy from the clean fetched base.
    copyFileSync(fetchedPath, builtPath);
    iconBase(builtPath);
    // Move the fetched base aside so pkg falls back to our built- base.
    renameSync(fetchedPath, fetchedPath + ".orig");
    console.log(`Prepared icon'd base: ${builtPath}`);
    ready++;
  }
}

// Re-runs after the fetched base was already moved aside: just ensure a
// built- base exists (already icon'd from a previous run).
if (!ready) {
  for (const verDir of readdirSync(cacheRoot)) {
    const dir = join(cacheRoot, verDir);
    for (const f of readdirSync(dir)) {
      if (/^built-.*win-x64$/.test(f)) { ready++; console.log(`Using existing icon'd base: ${join(dir, f)}`); }
    }
  }
}

if (!ready) {
  console.error(`No win-x64 base found. Run "npx pkg dist/server.cjs --targets node18-win-x64" once, then rebuild.`);
  process.exit(1);
}
