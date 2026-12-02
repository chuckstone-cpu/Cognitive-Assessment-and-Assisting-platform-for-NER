// Checks for task A16 (clinic list and patient record).
//   npm run test:clinic

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5188, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const info = (label, value) => console.log(`INFO  ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 60_000 });

  // List
  await page.goto(`${base}/c`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-clinic-row]");
  const order = await page.evaluate(() => [...document.querySelectorAll("[data-clinic-row]")].map((r) => r.dataset.clinicRow));
  info("clinic list order", order);
  check("patients with alerts come first", order.slice(0, 3).sort().join() === "bina,dhiren,rupali");
  const chip = await page.locator("[data-chip=uncalibrated]").count();
  const disclaimer = await page.getByText("Screening aid. Not a diagnosis.").count() + (await page.getByText("ই কেৱল পৰীক্ষাৰ সহায়ক। ৰোগ নিৰ্ণয় নহয়।").count());
  check("the list shows the UNCALIBRATED chip and the disclaimer next to the scores", chip >= 1 && disclaimer >= 1);
  const masked = await page.evaluate(() => [...document.querySelectorAll("[data-clinic-row] td.font-mono")].map((t) => t.textContent));
  check("ABHA numbers are masked", masked.every((m) => /^XX-XXXX-XXXX-\d{4}$/.test(m)), masked[0]);
  await page.locator("[role=switch]").click();
  await page.waitForTimeout(300);
  const flagged = await page.evaluate(() => [...document.querySelectorAll("[data-clinic-row]")].map((r) => r.dataset.clinicRow));
  info("flagged only", flagged);
  check("'Flagged only' hides patients with no flag and no alert", !flagged.includes("joymoti") && flagged.includes("bina"));
  const trends = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-clinic-row]")].map((r) => [r.dataset.clinicRow, r.querySelector("[data-trend]")?.dataset.trend])));
  info("30-day trend arrows", trends);

  // Dhiren overview
  await page.goto(`${base}/c/patient/dhiren?tab=overview`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-ability-chart] .recharts-line");
  const series = await page.evaluate(async () => {
    const rows = await window.__xoworoni.db.abilities.where("patientId").equals("dhiren").toArray();
    const by = new Map();
    for (const r of rows) by.set(r.date, [...(by.get(r.date) ?? []), r.theta]);
    const pts = [...by.entries()].sort().map(([d, t]) => t.reduce((a, b) => a + b, 0) / t.length);
    const m = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    return { first: m(pts.slice(0, 13)), last: m(pts.slice(-26)) };
  });
  const chart = await page.evaluate(() => ({
    band: !!document.querySelector("[data-ability-chart] .recharts-area-area"),
    dashed: !!document.querySelector("[data-ability-chart] .recharts-reference-line line[stroke-dasharray]"),
    events: document.querySelectorAll("[data-ability-chart] .recharts-reference-dot").length,
  }));
  info("Dhiren: mean theta first two weeks vs last month; chart parts", { ...series, ...chart });
  check("Dhiren's overview shows a falling line with a shaded error band and a dashed baseline", series.last < series.first - 0.5 && chart.band && chart.dashed);
  check("triage events are marked on the line", chart.events >= 1);
  const maxima = await page.evaluate(() => [...document.querySelectorAll("[data-domain]")].map((d) => Number(d.dataset.max)));
  const total = await page.locator("[data-domain-total]").textContent();
  check("domain maxima are 8, 5, 2, 3, 4, 8 and sum to 30", maxima.join() === "8,5,2,3,4,8" && total.endsWith("/30"), `${maxima.join(", ")}; ${total}`);
  check("UNCALIBRATED and the disclaimer show on the overview", (await page.locator("[data-chip=uncalibrated]").count()) >= 1 && (await page.locator("[data-disclaimer]").count()) >= 2);

  // Domains
  await page.goto(`${base}/c/patient/dhiren?tab=domains`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-domain-card] .recharts-line");
  const cards = await page.locator("[data-domain-card]").count();
  const rows5 = await page.evaluate(() => [...document.querySelectorAll("[data-domain-card] tbody")].map((b) => b.children.length));
  check("domains: six small charts, each with the last five sessions", cards === 6 && rows5.every((n) => n === 5));
  check("UNCALIBRATED and the disclaimer show on the domains tab", (await page.locator("[data-chip=uncalibrated]").count()) >= 1 && (await page.locator("[data-disclaimer]").count()) >= 1);

  // Rupali voice
  await page.goto(`${base}/c/patient/rupali?tab=voice`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-voice-chart] .recharts-line");
  const voice = await page.evaluate(async () => {
    const rows = (await window.__xoworoni.db.acoustics.where("patientId").equals("rupali").toArray()).sort((a, b) => a.date.localeCompare(b.date));
    const base = rows.slice(0, 13);
    const m = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const sd = (xs) => Math.sqrt(m(xs.map((x) => (x - m(xs)) ** 2)));
    const j = base.map((r) => r.jitterPct);
    const s = base.map((r) => r.shimmerPct);
    return {
      jitterBaseHi: +(m(j) + sd(j)).toFixed(2),
      last3Jitter: rows.slice(-3).map((r) => r.jitterPct),
      shimmerBaseHi: +(m(s) + sd(s)).toFixed(2),
      last3Shimmer: rows.slice(-3).map((r) => r.shimmerPct),
      charts: document.querySelectorAll("[data-voice-chart]").length,
      bands: document.querySelectorAll("[data-voice-chart] .recharts-reference-area").length,
    };
  });
  info("Rupali voice", voice);
  check(
    "Rupali's voice tab shows the jump in jitter and shimmer in the last three sessions, against her baseline band",
    voice.charts === 4 && voice.bands === 4 && voice.last3Jitter.every((x) => x > voice.jitterBaseHi * 1.5) && voice.last3Shimmer.every((x) => x > voice.shimmerBaseHi * 1.5),
  );
  check("the voice tab says nothing was transcribed or stored", (await page.locator("[data-voice-note]").count()) === 1);

  // Record
  await page.goto(`${base}/c/patient/dhiren?tab=record`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-fhir-viewer]");
  const dl = page.waitForEvent("download");
  await page.getByText("Download .json").click();
  const file = await dl;
  info("download", file.suggestedFilename());
  check("the record tab shows the placeholder FHIR JSON and downloads it", (await page.locator("[data-fhir-viewer] details").count()) > 3 && file.suggestedFilename().endsWith(".json"));
  await page.fill("#notes", "Review at next PHC visit.");
  await page.waitForTimeout(400);
  await page.reload({ waitUntil: "networkidle" });
  await page.waitForSelector("#notes:not([disabled])");
  check("notes are kept on this device", (await page.inputValue("#notes")) === "Review at next PHC visit.");

  info("console errors", errors);
  check("no console errors on the clinic pages", errors.length === 0);
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:clinic ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
