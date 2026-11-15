#!/usr/bin/env node
// Downloads every image listed in a state pack's assets-manifest.json.
// No dependencies. Needs Node 18+ (built-in fetch).
//
//   node tools/fetch-assets.mjs                      -> pack "assam", into app/public/packs/assam/img
//   node tools/fetch-assets.mjs assam some/other/dir -> custom output folder
//
// Safe to re-run: files that already exist are skipped.
// Wikimedia throttles fast clients, so this waits between files and backs off on HTTP 429.

import { readFile, writeFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pack = process.argv[2] || "assam";
const outDir = path.resolve(root, process.argv[3] || `app/public/packs/${pack}/img`);
const manifestPath = path.join(root, "content", "packs", pack, "assets-manifest.json");
const UA = "ner-cognitive-prototype-asset-fetch/1.0 (student hackathon prototype; node-fetch)";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
await mkdir(outDir, { recursive: true });

const results = [];
for (const a of manifest.assets) {
  const dest = path.join(outDir, a.file);
  try {
    const s = await stat(dest);
    if (s.size > 2000) {
      results.push({ id: a.id, status: "skipped (exists)", bytes: s.size });
      continue;
    }
  } catch {}
  let status = "FAILED";
  let bytes = 0;
  for (let attempt = 1; attempt <= 5; attempt++) {
    try {
      const res = await fetch(a.download_url, { headers: { "User-Agent": UA } });
      if (res.status === 429 || res.status >= 500) {
        await sleep(8000 * attempt);
        continue;
      }
      if (!res.ok) {
        status = `FAILED (HTTP ${res.status})`;
        break;
      }
      const type = res.headers.get("content-type") || "";
      const buf = Buffer.from(await res.arrayBuffer());
      if (!type.startsWith("image/") || buf.length < 2000) {
        status = `FAILED (not an image: ${type}, ${buf.length} bytes)`;
        break;
      }
      await writeFile(dest, buf);
      bytes = buf.length;
      status = "downloaded";
      break;
    } catch (e) {
      status = `FAILED (${e.message})`;
      await sleep(4000 * attempt);
    }
  }
  results.push({ id: a.id, status, bytes });
  console.log(`${status.padEnd(18)} ${a.file}`);
  await sleep(1500);
}

// Attribution file: required by the CC BY / CC BY-SA licences. Ship it with the app.
const lines = [
  `# Image credits: ${pack} pack`,
  "",
  "All photographs come from Wikimedia Commons and are used under the licence shown.",
  "Images were resized. No other changes were made unless noted in the app.",
  "",
  "| File | Shows | Author | Licence | Source |",
  "|---|---|---|---|---|",
  ...manifest.assets.map(
    (a) => `| ${a.file} | ${a.label_en} | ${(a.author || "unknown").replace(/\|/g, "/")} | ${a.license} | ${a.source_page} |`
  ),
  "",
];
await writeFile(path.join(outDir, "ATTRIBUTION.md"), lines.join("\n"), "utf8");

const failed = results.filter((r) => r.status.startsWith("FAILED"));
console.log(`\n${results.length - failed.length}/${results.length} images present in ${outDir}`);
if (failed.length) {
  console.log("FAILED ids (re-run the script; if they still fail, report them, do not substitute):");
  for (const f of failed) console.log(`  ${f.id}: ${f.status}`);
  process.exitCode = 1;
}
