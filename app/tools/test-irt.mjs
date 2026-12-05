// Task B1: the adaptive engine in real sessions, in a real browser.
//   npm run test:irt
// Plays a weekly check and a practice session for the default patient and checks the clinic chart gains points.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5195, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();

const results = [];
function check(name, ok, detail = "") {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
}
const info = (label, value) => console.log(`INFO  ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

const sleep = (page, ms) => page.waitForTimeout(ms);

/** The visible patient screen: its data-screen and data-step. */
async function screen(page) {
  return page.evaluate(() => {
    const el = [...document.querySelectorAll("[data-screen]")].find((e) => e.checkVisibility());
    const stepEl = el?.closest("[data-step]") ?? el;
    return el ? { screen: el.dataset.screen, step: el.dataset.step ?? stepEl?.dataset.step ?? null } : { screen: null, step: null };
  });
}

async function centreOf(page, js) {
  const box = await page.evaluate(js);
  if (!box) throw new Error("element not found");
  return [box.x + box.w / 2, box.y + box.h / 2];
}
const rectOf = (selectorFn) => `(() => { const e = (${selectorFn})(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`;
const visibleShell = `() => [...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility())`;

async function clickMain(page) {
  const [x, y] = await centreOf(page, rectOf(`() => (${visibleShell})()?.querySelector("footer > div:last-child button")`));
  await page.mouse.click(x, y);
}
async function clickIn(page, selector, index = 0) {
  const [x, y] = await centreOf(page, rectOf(`() => [...(${visibleShell})().querySelectorAll(${JSON.stringify(selector)})][${index}]`));
  await page.mouse.click(x, y);
}
async function hasMain(page) {
  return page.evaluate((fn) => !!eval(fn)()?.querySelector("footer > div:last-child button"), visibleShell);
}
async function waitScreen(page, name, timeout = 20_000) {
  await page.waitForFunction(
    (n) => [...document.querySelectorAll("[data-screen]")].some((e) => e.dataset.screen === n && e.checkVisibility()),
    name,
    { timeout },
  );
}
const shotsDir = path.join(appDir, "..", "reports", "B1");
const fs = await import("node:fs");
fs.mkdirSync(shotsDir, { recursive: true });
fs.mkdirSync(path.join(appDir, "..", "reports", "B2"), { recursive: true });
const errors = [];

async function setDemo(page, patch) {
  await page.evaluate((p) => {
    const raw = localStorage.getItem("xoworoni.demo");
    const cur = raw ? JSON.parse(raw) : { state: {}, version: 0 };
    cur.state = { ...cur.state, ...p };
    localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
  }, patch);
}

async function chart(page, id) {
  await page.goto(`${base}/c/patient/${id}?tab=overview`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-ability-chart] .recharts-line", { timeout: 30_000 });
  await sleep(page, 800);
  return page.evaluate(() => {
    const e = document.querySelector("[data-ability-chart]");
    return { points: Number(e.dataset.points), lastDate: e.dataset.lastDate, lastTheta: Number(e.dataset.lastTheta) };
  });
}

/** Plays today's session from the home screen to /p/done, answering mostly right. */
async function playSession(page) {
  await page.goto(`${base}/p`, { waitUntil: "networkidle" });
  await waitScreen(page, "home", 30_000);
  await clickMain(page);
  let targets = [];
  for (let guard = 0; guard < 60 && !page.url().endsWith("/p/done"); guard++) {
    await page.waitForFunction(() => [...document.querySelectorAll("[data-screen]")].some((e) => e.checkVisibility()) || location.pathname === "/p/done");
    if (page.url().endsWith("/p/done")) break;
    await sleep(page, 650);
    const s = await screen(page);
    if (s.screen === "done") break;
    if (s.screen === "intro" || s.screen === "outro" || s.screen === "drum-play" || s.screen === "drawing") await clickMain(page);
    else if (s.screen === "learn-show") await waitScreen(page, "learn-tap", 30_000);
    else if (s.screen === "learn-tap") {
      const tiles = await page.locator("[data-screen=learn-tap] [data-choice]").count();
      for (let i = 0; i < tiles; i++) {
        await clickIn(page, "[data-choice]", i);
        await sleep(page, 250);
      }
      await sleep(page, 300);
      await clickMain(page);
      await sleep(page, 400);
      targets = await page.evaluate(() => window.__xoworoni.lastResult?.raw?.targets ?? []);
    } else if (s.screen === "recall") {
      // Three of the four things the learning screen showed: mostly right.
      const order = await page.evaluate(() => [...document.querySelectorAll("[data-screen=recall] [data-pack-image]")].map((e) => e.dataset.packImage));
      let picked = 0;
      for (const id of targets.length ? targets : order.slice(0, 4)) {
        const i = order.indexOf(id);
        if (i >= 0 && picked < 3) {
          await clickIn(page, "[data-choice]", i);
          picked++;
          await sleep(page, 250);
        }
      }
      await clickMain(page);
    } else if (s.screen === "body-helper") {
      await clickIn(page, "[data-helper-strip] button", 0);
      await sleep(page, 200);
    } else if (s.screen === "body-figure") {
      const box = await page.evaluate(() => {
        const r = document.querySelector("[data-body-figure]").getBoundingClientRect();
        return { x: r.x + (173 / 300) * r.width, y: r.y + (365 / 520) * r.height };
      });
      await page.mouse.click(box.x, box.y);
      await sleep(page, 800);
    } else if (s.screen === "language-cue" || s.screen === "language-listening") {
      for (let i = 0; i < 8; i++) {
        await clickIn(page, "[data-helper-strip] button", 0);
        await sleep(page, 300);
      }
    } else if (s.screen === "judgment") {
      await page.waitForSelector('[data-screen=judgment][data-active="true"]', { timeout: 15_000 });
      await sleep(page, 600);
      await clickIn(page, '[data-kind="key"] [data-choice]');
      await sleep(page, 250);
      await clickIn(page, '[data-kind="extra"] [data-choice]');
      await sleep(page, 250);
      await clickMain(page);
    } else if (s.screen === "drum-demo") await waitScreen(page, "drum-play", 15_000);
    else throw new Error(`unexpected screen ${JSON.stringify(s)}`);
  }
}

/** The ASHA collects and delivers (task C3): only then does the clinic see the session. */
const deliverToClinic = (page) =>
  page.evaluate(async () => {
    const { collectBundles, deliverBundles } = await import("/src/data/index.ts");
    await collectBundles();
    await deliverBundles();
  });

const lastLive = (page) =>
  page.evaluate(async () => {
    const db = window.__xoworoni.db;
    const live = (await db.sessions.toArray()).filter((s) => s.source === "live").sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    const s = live.at(-1);
    const abilities = await db.abilities.where("sessionId").equals(s.id).toArray();
    return {
      id: s.id,
      kind: s.kind,
      date: s.date,
      complete: s.complete,
      total: s.total,
      scores: Object.fromEntries(Object.entries(s.domains).map(([d, r]) => [d, r.score])),
      items: Object.fromEntries(s.steps.filter((x) => x.stepId !== "memoryLearn").map((x) => [x.gameId, x.itemId])),
      correct: Object.fromEntries(s.steps.filter((x) => x.stepId !== "memoryLearn").map((x) => [x.gameId, Math.round(x.result.correct * 100) / 100])),
      abilities: Object.fromEntries(abilities.map((a) => [a.domain, { theta: a.theta, se: a.se, carried: !!a.carried }])),
    };
  });

const previousEstimates = (page, id) =>
  page.evaluate(async (pid) => {
    const db = window.__xoworoni.db;
    const rows = (await db.abilities.where("patientId").equals(pid).toArray()).sort((a, b) => a.date.localeCompare(b.date));
    const out = {};
    for (const r of rows) out[r.domain] = { theta: r.theta, se: r.se };
    return out;
  }, id);

try {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  const patient = "joymoti";

  // Fresh seed, teaching already done, real clock.
  await page.goto(`${base}/dev/console`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-count="patients"]')?.textContent === "5", null, { timeout: 30_000 });
  await page.getByText("Seed demo data").click();
  await page.waitForFunction(() => !document.body.innerText.includes("Working:") && document.querySelector("[data-fingerprint]")?.textContent?.length === 64, null, { timeout: 60_000 });
  await page.evaluate((id) => window.__xoworoni.db.patients.update(id, { taught: true }), patient);
  await setDemo(page, { currentPatientId: patient, dayOffset: 0, timeOfDay: "real" });
  // Sharing on (through the app's sealed ledger), so each session's bundle can reach the clinic (task C3).
  await page.evaluate(async (id) => {
    const { changeConsent } = await import("/src/data/index.ts");
    await changeConsent(id, `guardian-${id}`, { games: true, voice: false, camera: false, share: true, research: false });
  }, patient);

  console.log("\n== B1 weekly check ==");
  const before = await chart(page, patient);
  await page.screenshot({ path: path.join(shotsDir, "01-clinic-before.png") });
  info("clinic chart before", before);
  const priorEst = await previousEstimates(page, patient);
  info("estimates before (last seeded session)", priorEst);

  await playSession(page);
  await deliverToClinic(page);
  const check1 = await lastLive(page);
  info("check session", check1);
  check("today's first session is the weekly check", check1.kind === "check" && check1.complete);
  check(
    "the check gives the fixed scored items",
    check1.items.memory?.endsWith(":medium") && check1.items.drawing === "drawing:cube" && check1.items.judgment === "judgment:J1",
    JSON.stringify(check1.items),
  );
  const domains = ["memory", "body", "praxis", "drawing", "judgment", "language"];
  check("six ability rows are written for the session, none carried", domains.every((d) => check1.abilities[d] && !check1.abilities[d].carried));
  const moved = domains.map((d) => ({ d, delta: Math.round((check1.abilities[d].theta - priorEst[d].theta) * 1000) / 1000, correct: check1.correct[d] }));
  info("theta change per domain (with the credit given)", moved);
  check(
    "a full-credit answer never lowers a domain; a low-credit answer never raises it",
    moved.every((m) => (m.correct >= 0.99 ? m.delta >= 0 : true) && (m.correct <= 0.2 ? m.delta <= 0 : true)),
  );
  // B2: the weekly check's total is the sum of its six scores; the record's check history shows it, flagged by the engine.
  const sum = domains.reduce((a, d) => a + check1.scores[d], 0);
  check("B2: the check's total is the sum of its six domain scores", check1.total === sum, `${check1.total}/30`);
  const after = await chart(page, patient);
  const history = await page.evaluate(() =>
    [...document.querySelectorAll("[data-check-row]")].map((r) => ({
      date: r.dataset.checkRow,
      total: Number(r.dataset.checkTotal),
      flagged: r.dataset.flagged === "true",
    })),
  );
  info("B2: weekly-check history on the record (newest first)", history);
  check(
    "B2: today's check is first in the history, flagged at or below 24 (Joymoti, 0 to 6 years)",
    history[0]?.date === check1.date && history[0].total === check1.total && history[0].flagged === check1.total <= 24,
  );
  await page.screenshot({ path: path.join(shotsDir, "02-clinic-after-check.png") });
  await page.screenshot({ path: path.join(appDir, "..", "reports", "B2", "01-joymoti-live-check.png") });
  info("clinic chart after", after);
  check("the clinic chart gains a new point for today", after.points === before.points + 1 && after.lastDate === check1.date, `${before.points} -> ${after.points}`);

  console.log("\n== B1 practice session the next day ==");
  await setDemo(page, { dayOffset: 1 });
  const est = await previousEstimates(page, patient);
  await playSession(page);
  await deliverToClinic(page);
  const practice = await lastLive(page);
  info("practice session", practice);
  check("the next day is daily practice", practice.kind === "practice" && practice.complete);
  check("B2: a practice session has no total out of 30", practice.total === null);
  check(
    "practice never gives the scored cube or J1",
    practice.items.drawing !== "drawing:cube" && practice.items.judgment !== "judgment:J1",
    JSON.stringify(practice.items),
  );
  // Recompute the expected choice in the page, from the same estimates.
  const expected = await page.evaluate(async (e) => {
    const { buildBank, planSession } = await import("/src/games/bank.ts");
    const { defaultPack } = await import("/src/pack/index.ts");
    const { demoToday } = await import("/src/data/clock.ts");
    const bank = buildBank({ memorySets: defaultPack.memorySets, scenarios: defaultPack.judgmentScenarios, today: demoToday() });
    const thetas = Object.fromEntries(Object.entries(e).map(([d, v]) => [d, v.theta]));
    const plan = planSession(bank, "practice", thetas, {});
    return { plan: Object.fromEntries(Object.entries(plan).map(([d, i]) => [d, i.id])), thetas };
  }, est);
  info("estimates going into practice", expected.thetas);
  check("practice items are the Fisher-information choice at the current estimates", ["memory", "drawing", "judgment"].every((d) => practice.items[d] === expected.plan[d]), JSON.stringify(expected.plan));
  const after2 = await chart(page, patient);
  await page.screenshot({ path: path.join(shotsDir, "03-clinic-after-practice.png") });
  info("clinic chart after practice", after2);
  check("the clinic chart gains another point", after2.points === after.points + 1);
  check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:irt ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
