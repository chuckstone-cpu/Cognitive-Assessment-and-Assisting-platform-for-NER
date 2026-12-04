// Checks for task B4 (triage computed from the data), in a real browser.
//   npm run test:triage

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shotsDir = path.join(appDir, "..", "reports", "B4");
fs.mkdirSync(shotsDir, { recursive: true });
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5197, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const info = (label, value) => console.log(`INFO  ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);
const setDemo = (page, patch) =>
  page.evaluate((p) => {
    const raw = localStorage.getItem("xoworoni.demo");
    const cur = raw ? JSON.parse(raw) : { state: {}, version: 0 };
    cur.state = { ...cur.state, ...p };
    localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
  }, patch);
const openAlerts = (page) =>
  page.evaluate(async () =>
    (await window.__xoworoni.db.alerts.toArray())
      .filter((a) => a.status === "open")
      .map((a) => ({ id: a.id, patient: a.patientId, rule: a.rule, audience: a.audience.join("+"), colour: a.ashaColour, urgent: a.urgent, raisedAt: a.raisedAt, detail: a.detail }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  );

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/dev/console`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-count="patients"]')?.textContent === "5", null, { timeout: 60_000 });

  console.log("\n== B4 alerts computed from the seed data ==");
  const alerts = await openAlerts(page);
  for (const a of alerts) info(`${a.patient} ${a.rule}`, { audience: a.audience, colour: a.colour, urgent: a.urgent, raisedAt: a.raisedAt, detail: a.detail });
  const asha = alerts.filter((a) => a.audience.includes("asha"));
  const family = alerts.filter((a) => a.audience === "family");
  check(
    "three alerts for the ASHA: Dhiren decline (amber), Rupali voice (amber, urgent), Bina below cut-off (blue)",
    asha.length === 3 &&
      asha.some((a) => a.patient === "dhiren" && a.rule === "decline" && a.colour === "amber") &&
      asha.some((a) => a.patient === "rupali" && a.rule === "voice" && a.colour === "amber" && a.urgent) &&
      asha.some((a) => a.patient === "bina" && a.rule === "belowCutoff" && a.colour === "blue"),
  );
  check("one family-only alert: Abdul not playing", family.length === 1 && family[0].patient === "abdul" && family[0].rule === "notPlaying");
  check("nothing else (Joymoti raises no alert)", alerts.length === 4 && !alerts.some((a) => a.patient === "joymoti"));

  await page.goto(`${base}/a`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(shotsDir, "01-asha-computed-alerts.png") });
  const ashaCards = await page.evaluate(() => document.querySelectorAll("[data-alert-id], [data-alert]").length);
  info("ASHA alert cards on screen", ashaCards);

  console.log("\n== B4 moving the clock raises and clears 'not playing' ==");
  await setDemo(page, { dayOffset: 5 });
  await page.goto(`${base}/dev/console`, { waitUntil: "networkidle" });
  await page.waitForFunction(async () => (await window.__xoworoni.db.alerts.toArray()).some((a) => a.id === "alert-joymoti-notPlaying"), null, { timeout: 20_000 });
  const later = await openAlerts(page);
  const joy = later.find((a) => a.id === "alert-joymoti-notPlaying");
  info("Joymoti after 5 days ahead", joy);
  check("five days later, Joymoti gets a family-only 'not playing' alert", joy?.audience === "family" && joy.colour === null);
  check("the ASHA list still has only the three clinical alerts", later.filter((a) => a.audience.includes("asha")).length === 3);
  await page.goto(`${base}/g`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(shotsDir, "02-family-not-playing.png") });

  // She plays again: a session today, then triage (as finishSession does).
  const cleared = await page.evaluate(async () => {
    const { runTriage, demoToday } = await import("/src/data/index.ts");
    const today = demoToday();
    await window.__xoworoni.db.sessions.add({
      id: `joymoti-${today}-test`, patientId: "joymoti", date: today, startedAt: `${today}T09:00:00`, endedAt: `${today}T09:10:00`,
      kind: "practice", complete: true, source: "live", domains: {}, total: null, steps: [], flowers: 6, helperAssisted: false,
    });
    const open = await runTriage(today);
    return open.some((a) => a.id === "alert-joymoti-notPlaying");
  });
  check("after she plays again, the 'not playing' alert is removed", cleared === false);

  // A visited alert stays visited when triage runs again.
  const visited = await page.evaluate(async () => {
    const { runTriage, demoToday } = await import("/src/data/index.ts");
    await window.__xoworoni.db.alerts.update("alert-dhiren-decline", { status: "visited", outcome: "fine" });
    await runTriage(demoToday());
    return (await window.__xoworoni.db.alerts.get("alert-dhiren-decline"))?.status;
  });
  check("an alert the ASHA has visited is not reopened by the next run", visited === "visited");

  check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:triage ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
