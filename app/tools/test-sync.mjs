// Checks for tasks C1 (consent ledger seal) and C3 (encrypted bundles and the data-mule flow), in a real browser.
//   npm run test:sync

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { freshSeed, playSession, setDemo, setScopes, sleep, useBase } from "./lib/helpers.mjs";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shots = (task) => {
  const dir = path.join(appDir, "..", "reports", task);
  fs.mkdirSync(dir, { recursive: true });
  return (page, name) => page.screenshot({ path: path.join(dir, `${name}.png`) });
};
const shotC1 = shots("C1");
const shotC3 = shots("C3");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5201, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
useBase(base);
const browser = await chromium.launch();

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const info = (label, value) => console.log(`INFO  ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

const chartPoints = async (page, id) => {
  await page.goto(`${base}/c/patient/${id}?tab=overview`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-ability-chart] .recharts-line", { timeout: 30_000 });
  return Number(await page.locator("[data-ability-chart]").getAttribute("data-points"));
};
const bundleFor = (page, sessionId) => page.evaluate(async (sid) => (await window.__xoworoni.db.bundles.toArray()).find((b) => b.sessionId === sid) ?? null, sessionId);
const lastLiveId = (page) =>
  page.evaluate(async () => (await window.__xoworoni.db.sessions.toArray()).filter((s) => s.source === "live").sort((a, b) => a.startedAt.localeCompare(b.startedAt)).at(-1)?.id);
const openSync = async (page) => {
  await page.goto(`${base}/a/sync`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-sync-columns]");
  await sleep(page, 800);
};

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  const patient = "joymoti";
  await freshSeed(page, patient);
  await setDemo(page, { currentPatientId: patient, dayOffset: 0, timeOfDay: "real", network: { village: false, asha4g: true, phc: false }, engines: { camera: false, mic: false, simulateAnimals: false } });

  // ---------------- C1 ----------------
  console.log("\n== C1 consent ledger ==");
  await setScopes(page, patient, { voice: true, share: true });
  await setScopes(page, patient, { voice: false, share: true });
  await setScopes(page, patient, { voice: false, share: true, research: true });
  await page.goto(`${base}/g/consent`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-ledger] tbody tr");
  const rows = await page.locator("[data-ledger] tbody tr").count();
  await page.getByRole("button", { name: /Verify/ }).click();
  await page.waitForSelector("[data-ledger-check]");
  const intact = await page.locator("[data-ledger-check]").getAttribute("data-ledger-check");
  const hashes = await page.evaluate(async (id) => (await window.__xoworoni.db.consents.where("patientId").equals(id).toArray()).map((e) => ({ prev: e.prevHash?.slice(0, 10) ?? null, hash: e.hash?.slice(0, 10) })), patient);
  info("ledger (first 10 hex of prevHash and hash)", hashes);
  check("C1: the sealed ledger verifies as intact", intact === "intact" && rows === 3 && hashes[1].prev === hashes[0].hash && hashes[2].prev === hashes[1].hash);
  await shotC1(page, "01-ledger-intact");

  // Edit row 2 "in dev tools": change one choice without re-sealing.
  const original = await page.evaluate(async (id) => {
    const db = window.__xoworoni.db;
    const list = (await db.consents.where("patientId").equals(id).toArray()).sort((a, b) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id));
    const row2 = list[1];
    await db.consents.update(row2.id, { "scopes.camera": !row2.scopes.camera });
    return row2;
  }, patient);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector("[data-ledger] tbody tr");
  await page.getByRole("button", { name: /Verify/ }).click();
  await page.waitForSelector("[data-ledger-check]");
  const broken = await page.evaluate(() => ({ state: document.querySelector("[data-ledger-check]").dataset.ledgerCheck, row: document.querySelector("[data-ledger-check]").dataset.brokenRow, marked: [...document.querySelectorAll("[data-ledger] tbody tr")].findIndex((r) => r.dataset.broken === "true") + 1 }));
  info("after editing row 2", broken);
  check("C1: after editing one entry, Verify shows broken at row 2 (and marks that row)", broken.state === "broken" && broken.row === "2" && broken.marked === 2);
  await shotC1(page, "02-ledger-broken-row-2");
  await page.evaluate((row) => window.__xoworoni.db.consents.put(row), original);

  // ---------------- C3 ----------------
  console.log("\n== C3 encrypted bundles and the data-mule flow ==");
  const before = await chartPoints(page, patient);
  await playSession(page, "helper");
  const sid = await lastLiveId(page);
  const made = await bundleFor(page, sid);
  info("bundle made at the end of the session", made && { id: made.id, holder: made.holder, sizeBytes: made.sizeBytes, sha256: made.sha256, destination: made.destination, lifetimeDays: made.lifetimeDays });
  check("C3: with sharing on, a bundle is made on the tablet at the end of the session", made?.holder === "tablet" && /^[0-9a-f]{64}$/.test(made.sha256 ?? ""));
  const notYet = await chartPoints(page, patient);
  check("C3: before collect and deliver, the session is not in the clinic view", notYet === before, `${before} -> ${notYet}`);
  await openSync(page);
  await shotC3(page, "01-new-bundle-on-tablet");

  await page.locator("[data-collect]").click();
  await page.waitForFunction(async (s) => (await window.__xoworoni.db.bundles.toArray()).find((b) => b.sessionId === s)?.holder === "asha", sid, { timeout: 20_000 });
  await sleep(page, 1500);
  const carried = await bundleFor(page, sid);
  const opaque = await page.evaluate((cipher) => {
    const tryParse = (t) => {
      try {
        JSON.parse(t);
        return true;
      } catch {
        return false;
      }
    };
    return { asText: tryParse(cipher), afterBase64: tryParse(atob(cipher)), hasName: atob(cipher).includes("Joymoti") };
  }, carried.payloadCipher);
  info("payload held by the ASHA phone (first 60 base64 characters)", carried.payloadCipher.slice(0, 60));
  info("does it parse as JSON?", opaque);
  check("C3: the payload held by the ASHA is ciphertext and cannot be parsed as JSON", carried.holder === "asha" && !opaque.asText && !opaque.afterBase64 && !opaque.hasName);
  await shotC3(page, "02-bundle-carried-by-asha");
  await page.getByRole("button", { name: /Open a bundle|open/i }).first().click();
  await page.waitForSelector("[data-envelope]");
  await sleep(page, 400);
  await shotC3(page, "02b-envelope-ciphertext");
  // Save the bundle as a file (the one real transport).
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: /Save bundle as a file/ }).click();
  const file = await dl;
  const saved = fs.readFileSync(await file.path(), "utf8");
  info("saved file", { name: file.suggestedFilename(), bytes: saved.length });
  await page.keyboard.press("Escape");
  await sleep(page, 700);

  await page.locator("[data-deliver]").click();
  await page.waitForFunction(async (s) => (await window.__xoworoni.db.bundles.toArray()).find((b) => b.sessionId === s)?.holder === "clinic", sid, { timeout: 20_000 });
  await page.waitForSelector("[data-sync-message]");
  await sleep(page, 800);
  await shotC3(page, "03-bundle-delivered-to-clinic");
  const after = await chartPoints(page, patient);
  const atClinic = await page.evaluate(async (s) => (await window.__xoworoni.db.sessions.get(s)).atClinic, sid);
  check("C3: after collect and deliver, the session appears in the clinic view", atClinic === true && after === before + 1, `${before} -> ${after}`);

  // Load the saved file: untouched it opens; one changed byte is refused with a clear message.
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xoworoni-bundle-"));
  const good = path.join(dir, "good.bundle.json");
  fs.writeFileSync(good, saved);
  const data = JSON.parse(saved);
  const bytes = Buffer.from(data.bundle.payloadCipher, "base64");
  bytes[Math.floor(bytes.length / 2)] ^= 0x01;
  data.bundle.payloadCipher = bytes.toString("base64");
  const bad = path.join(dir, "tampered.bundle.json");
  fs.writeFileSync(bad, JSON.stringify(data, null, 2));
  await openSync(page);
  await page.setInputFiles("[data-bundle-input]", good);
  await page.waitForSelector("[data-sync-message]");
  const okMessage = await page.evaluate(() => ({ state: document.querySelector("[data-sync-message]").dataset.syncMessage, text: document.querySelector("[data-sync-message]").textContent }));
  info("loading the untouched file", okMessage);
  check("C3: the untouched bundle file loads (seal and decryption check out)", okMessage.state === "ok");
  const countBefore = await page.evaluate(async () => (await window.__xoworoni.db.bundles.toArray()).length);
  await page.setInputFiles("[data-bundle-input]", bad);
  await page.waitForFunction(() => document.querySelector("[data-sync-message]")?.dataset.syncMessage === "failed", null, { timeout: 10_000 });
  const badMessage = await page.locator("[data-sync-message]").textContent();
  const countAfter = await page.evaluate(async () => (await window.__xoworoni.db.bundles.toArray()).length);
  info("loading the file with one byte changed", badMessage);
  check("C3: one changed byte makes the import fail with a clear message, and nothing is stored", /changed or damaged/.test(badMessage) && /SHA-256/.test(badMessage) && countAfter === countBefore);
  await shotC3(page, "04-tampered-file-refused");
  fs.rmSync(dir, { recursive: true, force: true });

  // Sharing off: no bundle.
  await setScopes(page, patient, { voice: false, share: false });
  await setDemo(page, { dayOffset: 1 });
  await playSession(page, "helper");
  const sid2 = await lastLiveId(page);
  check("C3: with consent.share off, no bundle is made", sid2 !== sid && (await bundleFor(page, sid2)) === null);

  check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:sync ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
