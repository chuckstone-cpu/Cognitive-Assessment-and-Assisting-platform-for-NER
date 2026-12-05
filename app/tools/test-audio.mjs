// Checks for task C4 (recorded prompts), in a real browser.
//   npm run test:audio
// 1. The audio script lists every key speak() is called with during a full session, the album and the family
//    pages, exactly once. 2. With a test mp3 in place for one key, that prompt plays the file.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { freshSeed, playSession, setDemo, sleep, useBase } from "./lib/helpers.mjs";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const csvPath = path.join(appDir, "..", "content", "packs", "assam", "audio-script.csv");
const TEST_KEY = "p.album";
const clipPath = path.join(appDir, "public", "packs", "assam", "audio", `${TEST_KEY}.mp3`);

/** A short silent MP3: 40 MPEG-1 Layer III frames (128 kbps, 44.1 kHz) with empty side information. */
function silentMp3() {
  const frame = Buffer.alloc(417);
  frame.set([0xff, 0xfb, 0x90, 0x64]);
  return Buffer.concat(Array.from({ length: 40 }, () => frame));
}

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const info = (label, value) => console.log(`INFO  ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

// The script output, read as CSV (quoted fields).
function csvKeys() {
  const lines = fs.readFileSync(csvPath, "utf8").trim().split("\n").slice(1);
  return lines.map((l) => JSON.parse(l.slice(0, l.indexOf('",') + 1).replaceAll('""', '\\"')));
}

const existedBefore = fs.existsSync(clipPath);
if (!existedBefore) fs.writeFileSync(clipPath, silentMp3());
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5202, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
useBase(base);
const browser = await chromium.launch({ args: ["--autoplay-policy=no-user-gesture-required"] });

try {
  console.log("\n== C4 the audio script ==");
  const keys = csvKeys();
  const unique = new Set(keys);
  info("rows in audio-script.csv", keys.length);
  check("the CSV lists each key once", unique.size === keys.length);

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await ctx.addInitScript(() => {
    window.__plays = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      const entry = { src: this.src, ok: null };
      window.__plays.push(entry);
      return play.call(this).then(
        (v) => ((entry.ok = true), v),
        (e) => ((entry.ok = String(e)), Promise.reject(e)),
      );
    };
  });
  const page = await ctx.newPage();
  const requests = [];
  page.on("request", (r) => requests.push(new URL(r.url()).pathname));
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await freshSeed(page, "joymoti");
  await setDemo(page, { currentPatientId: "joymoti", dayOffset: 0, timeOfDay: "real", engines: { camera: false, mic: false, simulateAnimals: false } });

  // A full session, then the album (the list, two pictures), then the family pages' Listen buttons.
  await playSession(page, "helper");
  const spoken = new Set(await page.evaluate(() => [...window.__xoworoni.spoken]));
  await page.goto(`${base}/p/album`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-screen=album-list]");
  await sleep(page, 2500);
  const plays = await page.evaluate(() => window.__plays);
  const voice = await page.evaluate(async () => (await import("/src/i18n/speak.ts")).useSpeechStore.getState().voice);
  for (const i of [0, 1]) {
    await page.goto(`${base}/p/album?album=album.home&i=${i}`, { waitUntil: "networkidle" });
    await sleep(page, 1500);
  }
  await page.goto(`${base}/g`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-plain-state]");
  for (const b of await page.getByRole("button", { name: /Listen|শুনক/ }).all()) {
    await b.click();
    await sleep(page, 700);
  }
  for (const k of await page.evaluate(() => [...window.__xoworoni.spoken])) spoken.add(k);
  // "instruction" is the fallback key of a screen whose text is not a pack string (nothing to record ahead).
  const missing = [...spoken].filter((k) => k !== "instruction" && !unique.has(k));
  info("keys spoken during the walk", spoken.size);
  check("every key spoken in a full session, the album and the family home is in the audio script", missing.length === 0, missing.join(", "));

  console.log(`\n== C4 a test recording for ${TEST_KEY} ==`);
  const fetched = requests.filter((p) => p.endsWith(`/audio/${TEST_KEY}.mp3`));
  const ourPlay = plays.find((p) => p.src.endsWith(`/audio/${TEST_KEY}.mp3`));
  info("audio played on the album list", plays.map((p) => ({ src: new URL(p.src).pathname, ok: p.ok })));
  info("speak() voice", voice);
  check(`with ${TEST_KEY}.mp3 in place, the album prompt plays the file`, fetched.length > 0 && ourPlay?.ok === true && voice?.kind === "recording");
  const others = requests.filter((p) => p.startsWith("/packs/") && p.includes("/audio/") && !p.endsWith(`/audio/${TEST_KEY}.mp3`));
  check("keys without a recording are never fetched (no probing)", others.length === 0, others.slice(0, 3).join(", "));
  check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
  if (!existedBefore) fs.rmSync(clipPath, { force: true });
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:audio ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
