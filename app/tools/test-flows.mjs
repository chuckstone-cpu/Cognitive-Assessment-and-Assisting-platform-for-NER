// Flow checks for tasks A4, A5 and A6, in a real browser.
//   npm run test:flows
// Prints PASS/FAIL per check and the facts the reports need (table counts, story summary, a saved result).

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5194, strictPort: false } });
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
  await sleep(page, 650); // the new-screen input guard (rule T6)
}
async function setDemo(page, patch) {
  await page.evaluate((p) => {
    const raw = localStorage.getItem("xoworoni.demo");
    const cur = raw ? JSON.parse(raw) : { state: {}, version: 0 };
    cur.state = { ...cur.state, ...p };
    localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
  }, patch);
}
const dbQuery = (page, fn, arg) => page.evaluate(fn, arg);

try {
  // ---------------- A4: seed and demo console ----------------
  console.log("\n== A4 seed data and demo console ==");
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    await page.goto(`${base}/dev/console`, { waitUntil: "networkidle" });
    const count = (name) => page.locator(`[data-count="${name}"]`).textContent().then(Number);
    await page.waitForFunction(() => document.querySelector('[data-count="patients"]')?.textContent === "5", null, { timeout: 30_000 });
    check("first run seeds automatically", (await count("patients")) === 5);

    await page.getByText("Reset all data").click();
    await page.waitForFunction(() => document.querySelector('[data-count="sessions"]')?.textContent === "0", null, { timeout: 30_000 });
    check("reset empties the database", (await count("patients")) === 0 && (await count("sessions")) === 0);

    const seedAndPrint = async () => {
      await page.getByText("Seed demo data").click();
      await page.waitForFunction(() => !document.body.innerText.includes("Working:") && document.querySelector("[data-fingerprint]")?.textContent?.length === 64, null, {
        timeout: 60_000,
      });
      return page.locator("[data-fingerprint]").textContent();
    };
    const first = await seedAndPrint();
    const counts = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-count]")].map((e) => [e.dataset.count, Number(e.textContent)])));
    info("table counts after reset then seed", counts);
    const perPatient = await page.evaluate(async () => {
      const s = await window.__xoworoni.db.sessions.toArray();
      return s.reduce((acc, x) => ({ ...acc, [x.patientId]: (acc[x.patientId] ?? 0) + 1 }), {});
    });
    info("sessions per patient", perPatient);
    check("5 patients and about 90 days of sessions each", counts.patients === 5 && Object.values(perPatient).every((n) => n >= 75 && n <= 89));
    // Seeding can finish in under 600 ms: wait out the repeat guard (rule T6) before the next press.
    await page.waitForTimeout(700);
    await page.getByText("Reset all data").click();
    await page.waitForFunction(() => document.querySelector('[data-count="sessions"]')?.textContent === "0");
    const second = await seedAndPrint();
    info("fingerprint, first seed", first);
    info("fingerprint, second seed", second);
    check("seeding twice gives identical data", first === second);
    const summary = await page.evaluate(() =>
      [...document.querySelectorAll("[data-summary-row]")].map((r) => [...r.children].map((c) => c.textContent).join(" | ")),
    );
    info("story summary (patient | story | sessions | theta first 14 d | theta last 30 d | last jitter | days since last | last two checks)", "");
    for (const row of summary) console.log(`      ${row}`);
    await page.close();
  }

  // ---------------- A5: home, teaching, session runner ----------------
  console.log("\n== A5 patient home and game frame ==");
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(`${base}/p`, { waitUntil: "networkidle" });
  await waitScreen(page, "teach1", 30_000);
  // Teaching waits for the real action.
  await page.mouse.click(640, 450);
  await sleep(page, 700);
  check("teaching 1 ignores a touch elsewhere", (await screen(page)).screen === "teach1");
  await page.mouse.click(80, 84); // the speaker, top-left
  await waitScreen(page, "teach2");
  await page.mouse.click(1000, 300);
  await sleep(page, 700);
  check("teaching 2 ignores a touch elsewhere", (await screen(page)).screen === "teach2");
  await clickIn(page, "[data-choice]");
  await waitScreen(page, "teach3");
  await page.mouse.click(640, 450);
  await sleep(page, 700);
  check("teaching 3 ignores a touch elsewhere", (await screen(page)).screen === "teach3");
  await clickMain(page);
  await waitScreen(page, "home");
  check("teaching ends on the home screen after speaker, picture and red button", true);

  // Home picture by part of day.
  const pictures = {};
  for (const t of ["morning", "midday", "evening"]) {
    await setDemo(page, { timeOfDay: t });
    await page.reload({ waitUntil: "networkidle" });
    await waitScreen(page, "home");
    pictures[t] = await page.locator("[data-home-picture]").getAttribute("data-home-picture");
  }
  info("home picture by part of day", pictures);
  check("home picture changes with the time of day", pictures.morning === "tea_cup" && pictures.midday === "paddy_gold" && pictures.evening === "brahmaputra");
  await setDemo(page, { timeOfDay: "real" });
  await page.reload({ waitUntil: "networkidle" });
  await waitScreen(page, "home");

  // A full session. Picture changes in the learning demonstration are recorded inside the page.
  await page.evaluate(() => {
    window.__shows = [];
    new MutationObserver(() => {
      const i = document.querySelector("[data-show-index]")?.dataset.showIndex;
      if (i !== undefined && window.__shows.at(-1)?.index !== i) window.__shows.push({ index: i, at: performance.now() });
    }).observe(document.body, { subtree: true, childList: true, attributes: true });
  });
  await clickMain(page);
  const order = [];
  const showIndexes = [];
  let doubleTapChecked = false;
  let waitChecked = false;
  let learnGateChecked = false;
  let recallOrder = null;
  for (let guard = 0; guard < 60 && !page.url().endsWith("/p/done"); guard++) {
    await page.waitForFunction(() => [...document.querySelectorAll("[data-screen]")].some((e) => e.checkVisibility()) || location.pathname === "/p/done");
    if (page.url().endsWith("/p/done")) break;
    await sleep(page, 650);
    const s = await screen(page);
    if (s.screen === "done") break; // the finished screen can appear a moment before the address changes
    if (s.screen === "intro") {
      order.push(s.step);
      await clickMain(page);
    } else if (s.screen === "learn-show") {
      await waitScreen(page, "learn-tap", 30_000);
      const shows = await page.evaluate(() => window.__shows);
      showIndexes.push(...shows.map((x) => ({ index: x.index, atMs: Math.round(x.at - shows[0].at) })));
    } else if (s.screen === "learn-tap") {
      const tiles = await page.locator("[data-screen=learn-tap] [data-choice]").count();
      for (let i = 0; i < tiles; i++) {
        await clickIn(page, "[data-choice]", i);
        await sleep(page, 250);
        if (i === tiles - 2) {
          learnGateChecked = !(await hasMain(page));
        }
      }
      await sleep(page, 300);
      check("learn: Next appears only after all four pictures are touched", learnGateChecked && (await hasMain(page)), `${tiles} tiles`);
      await clickMain(page);
    } else if (s.screen === "recall") {
      recallOrder = await page.evaluate(() => [...document.querySelectorAll("[data-screen=recall] [data-pack-image]")].map((e) => e.dataset.packImage));
      for (const id of ["tea_cup", "eggs", "rice"]) {
        const i = recallOrder.indexOf(id);
        if (i >= 0) {
          await clickIn(page, "[data-choice]", i);
          await sleep(page, 250);
        }
      }
      await clickMain(page);
    } else if (s.screen === "body-helper") {
      await clickIn(page, "[data-helper-strip] button", 0); // "did it"
      await sleep(page, 200);
    } else if (s.screen === "body-figure") {
      const box = await page.evaluate(() => {
        const r = document.querySelector("[data-body-figure]").getBoundingClientRect();
        return { x: r.x + (173 / 300) * r.width, y: r.y + (365 / 520) * r.height };
      });
      await page.mouse.click(box.x, box.y); // the figure's left knee
      await sleep(page, 800);
    } else if (s.screen === "language-cue" || s.screen === "language-listening") {
      for (let i = 0; i < 8; i++) {
        await clickIn(page, "[data-helper-strip] button", 0); // "+1"
        await sleep(page, 300);
      }
    } else if (s.screen === "judgment") {
      await page.waitForSelector('[data-screen=judgment][data-active="true"]', { timeout: 15_000 });
      await page.waitForTimeout(600);
      await clickIn(page, '[data-kind="key"] [data-choice]');
      await sleep(page, 250);
      await clickIn(page, '[data-kind="extra"] [data-choice]');
      await sleep(page, 250);
      await clickMain(page);
    } else if (s.screen === "drum-demo") {
      await waitScreen(page, "drum-play", 15_000);
    } else if (s.screen === "drum-play" || s.screen === "drawing") {
      await clickMain(page);
    } else if (s.screen === "play-placeholder") {
      await clickMain(page);
    } else if (s.screen === "outro") {
      if (s.step === "body" && !doubleTapChecked) {
        await clickMain(page);
        await sleep(page, 300);
        await clickMain(page).catch(() => undefined);
        await sleep(page, 700);
        const after = await screen(page);
        check("double-tapping Next advances one step only", after.screen === "intro" && after.step === "praxis", `${after.screen} ${after.step}`);
        doubleTapChecked = true;
        continue;
      }
      if (s.step === "praxis" && !waitChecked) {
        await sleep(page, 30_000);
        const after = await screen(page);
        check("an outro panel stays put for 30 seconds", after.screen === "outro" && after.step === "praxis");
        waitChecked = true;
      }
      await clickMain(page);
    } else {
      throw new Error(`unexpected screen ${JSON.stringify(s)}`);
    }
  }
  info("step order", order);
  check(
    "Start runs seven steps in the fixed order and lands on /p/done",
    JSON.stringify(order) === JSON.stringify(["memoryLearn", "body", "praxis", "drawing", "judgment", "memoryRecall", "language"]) && page.url().endsWith("/p/done"),
  );

  // ---------------- A6: memory ----------------
  console.log("\n== A6 memory game ==");
  info("learn: picture shown and when (ms after the first)", showIndexes);
  const gaps = showIndexes.slice(1).map((s, i) => s.atMs - showIndexes[i].atMs);
  check("learn: four pictures one at a time, each about 3 seconds", showIndexes.length === 4 && gaps.every((g) => g >= 2800 && g <= 3600), `gaps ${gaps.join(", ")} ms`);
  info("recall tile order on screen", recallOrder);
  const unshuffled = ["tea_cup", "eggs", "soap", "jaggery", "rice", "banana", "fish", "orange"];
  check("recall shows eight tiles, shuffled", recallOrder?.length === 8 && JSON.stringify(recallOrder) !== JSON.stringify(unshuffled));
  check("recall comes after the four middle games", order.indexOf("memoryRecall") === 5);
  const saved = await dbQuery(page, async () => {
    const all = await window.__xoworoni.db.sessions.toArray();
    const live = all.filter((s) => s.source === "live");
    return live.at(-1);
  });
  const recallStep = saved.steps.find((s) => s.stepId === "memoryRecall");
  const learnStep = saved.steps.find((s) => s.stepId === "memoryLearn");
  info("saved session", { id: saved.id, kind: saved.kind, complete: saved.complete, flowers: saved.flowers, steps: saved.steps.map((s) => s.stepId), domains: saved.domains });
  info("memory learn result", learnStep.result);
  info("memory recall result", recallStep.result);
  check("weekly check uses set S1", saved.kind === "check" && recallStep.result.raw.setId === "S1");
  check(
    "score is 2 per target and false selections are recorded",
    recallStep.result.raw.hits === 2 && recallStep.result.raw.falseSelections === 1 && recallStep.result.raw.score === 4 && saved.domains.memory.score === 4,
  );
  check("the session is saved as complete with six flowers", saved.complete === true && saved.flowers === 6);
  const sixDomains = ["memory", "body", "praxis", "drawing", "judgment", "language"];
  const sum = sixDomains.reduce((a, d) => a + (saved.domains[d]?.score ?? NaN), 0);
  info("full session record (domains and total out of 30)", { kind: saved.kind, domains: Object.fromEntries(sixDomains.map((d) => [d, saved.domains[d]?.score])), total: saved.total });
  check("a complete session saves six domain scores and the total out of 30", sixDomains.every((d) => typeof saved.domains[d]?.score === "number") && saved.total === sum);

  await page.goto(`${base}/p`, { waitUntil: "networkidle" });
  await waitScreen(page, "home");
  check("after finishing, home shows today's games are done", (await page.locator("[data-done-today]").getAttribute("data-done-today")) === "true");

  // Next day: a practice session with a rotating set; leave half way.
  await page.evaluate(() => {
    const cur = JSON.parse(localStorage.getItem("xoworoni.demo"));
    cur.state.dayOffset = (cur.state.dayOffset ?? 0) + 1;
    localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
  });
  await page.reload({ waitUntil: "networkidle" });
  await waitScreen(page, "home");
  check("advancing one day makes a new session available", (await page.locator("[data-done-today]").getAttribute("data-done-today")) === "false");
  await clickMain(page);
  await waitScreen(page, "intro");
  await clickMain(page);
  await waitScreen(page, "learn-tap", 30_000);
  for (let i = 0; i < 4; i++) {
    await clickIn(page, "[data-choice]", i);
    await sleep(page, 250);
  }
  await clickMain(page);
  await waitScreen(page, "outro");
  await clickMain(page);
  await waitScreen(page, "intro");
  await page.mouse.click(1200, 84); // Home, top-right
  await waitScreen(page, "leave");
  check("Home during a game opens the keep-playing / stop-for-today screen", true);
  await clickIn(page, "[data-choice]", 1);
  await page.waitForURL(/\/p$/);
  const partial = await dbQuery(page, async () => {
    const all = await window.__xoworoni.db.sessions.toArray();
    return all.filter((s) => s.source === "live").at(-1);
  });
  info("partial session", { kind: partial.kind, complete: partial.complete, steps: partial.steps.map((s) => s.stepId), setId: partial.steps[0]?.result?.raw?.setId });
  check("stopping for today saves a partial session", partial.complete === false && partial.steps.length === 1);
  check("the next day's practice uses a rotating set, not S1", partial.kind === "practice" && partial.steps[0].result.raw.setId !== "S1");
  await ctx.close();

  // Rest screen after 60 seconds without a touch (fake clock).
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const p = await c.newPage();
    await p.clock.install();
    await p.goto(`${base}/p/session?state=intro-body`, { waitUntil: "networkidle" });
    await p.clock.runFor(2000);
    await p.clock.runFor(59_000);
    await p.clock.runFor(1000);
    const s = await screen(p);
    check("after 60 seconds without a touch the rest screen appears", s.screen === "rest", JSON.stringify(s));
    await p.clock.runFor(1000);
    await clickIn(p, "[data-choice]", 0);
    await p.clock.runFor(1000);
    const back = await screen(p);
    check("continue on the rest screen returns to the same place", back.screen === "intro" && back.step === "body", JSON.stringify(back));
    await c.close();
  }
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:flows ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
