// Task B5: the camera in the body game, in a real browser with Chrome's fake camera (a test pattern, no person).
//   npm run test:pose
// The model loads from /models/, the camera is on only during commands 1 to 4, and never without camera consent.

import path from "node:path";
import { fileURLToPath } from "node:url";
import fs0 from "node:fs";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5198, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    "--autoplay-policy=no-user-gesture-required",
  ],
});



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
const rectOf = (selectorFn) =>
  `(() => { const e = (${selectorFn})(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`;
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
  await page.waitForFunction((n) => [...document.querySelectorAll("[data-screen]")].some((e) => e.dataset.screen === n && e.checkVisibility()), name, {
    timeout,
  });
}
const shotsDir = path.join(appDir, "..", "reports", "B5");
const fs = await import("node:fs");
fs.mkdirSync(shotsDir, { recursive: true });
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
async function playSession(page, mode = "helper", onLanguage = null, onBody = null) {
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
      if (onBody) await onBody(page, s);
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
      if (onLanguage) await onLanguage(page);
      if (mode === "helper") {
        for (let i = 0; i < 8; i++) {
          await clickIn(page, "[data-helper-strip] button", 0);
          await sleep(page, 300);
        }
      } else {
        // The microphone counts by itself; wait for the game to end (eight names, or the minute).
        await page.waitForFunction(() => !document.querySelector("[data-screen^=language]")?.checkVisibility(), null, { timeout: 75_000 });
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

/** Counts getUserMedia calls on every page of the context; optionally makes every call fail as "denied". */
async function micSpy(ctx, deny = false) {
  await ctx.addInitScript((denyIt) => {
    window.__gum = 0;
    const md = navigator.mediaDevices;
    if (!md) return;
    const orig = md.getUserMedia.bind(md);
    window.__gumVideo = 0;
    md.getUserMedia = (c) => {
      window.__gum++;
      if (c?.video) window.__gumVideo++;
      return denyIt ? Promise.reject(new DOMException("Permission denied", "NotAllowedError")) : orig(c);
    };
  }, deny);
}

const lastSession = (page) =>
  page.evaluate(async () => {
    const db = window.__xoworoni.db;
    const live = (await db.sessions.toArray()).filter((s) => s.source === "live").sort((a, b) => a.startedAt.localeCompare(b.startedAt));
    const s = live.at(-1);
    const lang = s.steps.find((x) => x.stepId === "language");
    const acoustic = await db.acoustics.get(`${s.id}-voice`);
    return { id: s.id, raw: lang.result.raw, score: s.domains.language?.score, acoustic: acoustic ?? null };
  });

/** Looks through every stored row for audio: any Blob or ArrayBuffer outside the family photos table. */
const audioInDb = (page) =>
  page.evaluate(async () => {
    const db = window.__xoworoni.db;
    const found = [];
    const walk = (v, where) => {
      if (v instanceof Blob || v instanceof ArrayBuffer || ArrayBuffer.isView(v)) found.push(where);
      else if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, `${where}.${k}`);
    };
    for (const t of db.tables) {
      if (t.name === "familyPhotos") continue;
      for (const row of await t.toArray()) walk(row, t.name);
    }
    return found;
  });

async function setConsent(page, patient, voice) {
  await page.evaluate(
    async ({ id, voice }) => {
      const db = window.__xoworoni.db;
      const g = await db.guardians.where("patientId").equals(id).first();
      const all = await db.consents.where("patientId").equals(id).toArray();
      await db.consents.add({
        id: `consent-test-${Date.now()}`,
        patientId: id,
        guardianId: g?.id ?? "guardian-test",
        at: new Date().toISOString().slice(0, 19),
        action: all.length ? "change" : "grant",
        scopes: { games: true, voice, camera: true, share: true, research: false },
        prevHash: null,
        hash: null,
      });
    },
    { id: patient, voice },
  );
}


const cameraOn = (page) => page.evaluate(async () => (await import("/src/camera/pose.ts")).cameraIsOn());

try {
  const patient = "joymoti";
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["camera", "microphone"] });
  await micSpy(ctx);
  const page = await ctx.newPage();
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  // MediaPipe's WebAssembly runtime prints this one information line on the error channel; it is not an error.
  page.on("console", (m) => m.type() === "error" && !m.text().startsWith("INFO: Created TensorFlow Lite XNNPACK delegate") && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/dev/console`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-count="patients"]')?.textContent === "5", null, { timeout: 30_000 });
  await page.getByText("Seed demo data").click();
  await page.waitForFunction(() => !document.body.innerText.includes("Working:") && document.querySelector("[data-fingerprint]")?.textContent?.length === 64, null, { timeout: 60_000 });
  await page.evaluate((id) => window.__xoworoni.db.patients.update(id, { taught: true }), patient);
  await setConsent(page, patient, true);
  await setDemo(page, { currentPatientId: patient, dayOffset: 0, timeOfDay: "real", engines: { camera: true, mic: false, simulateAnimals: false } });

  console.log("\n== B5 camera consent on (fake camera) ==");
  const seen = [];
  let afterFour = null;
  await playSession(page, "helper", null, async (p, s) => {
    const n = seen.length;
    // Wait for the camera and the model, then record what the command looks like.
    await p.waitForFunction(() => document.querySelector("[data-camera-status]")?.dataset.cameraStatus === "on", null, { timeout: 60_000 });
    await sleep(p, 1500);
    const state = await p.evaluate(() => {
      const el = document.querySelector("[data-camera-status]");
      return { status: el.dataset.cameraStatus, personSeen: el.dataset.poseSeen === "true", progress: Number(el.dataset.poseProgress), video: el.querySelector("video").videoWidth };
    });
    seen.push({ command: s.screen, ...state, cameraOn: await cameraOn(p) });
    if (n === 0) await p.screenshot({ path: path.join(shotsDir, "01-body-command-camera-preview.png") });
  });
  // playSession pressed "did it" on each of commands 1 to 4 (no person in the fake picture); by now the figure
  // commands and the rest of the session have run.
  afterFour = await cameraOn(page);
  info("commands 1 to 4 with the camera", seen);
  const modelRequests = requests.filter((u) => u.includes("/models/")).map((u) => new URL(u).pathname);
  const external = requests.filter((u) => !u.startsWith(base) && !u.startsWith("data:") && !u.startsWith("blob:"));
  info("model files requested", [...new Set(modelRequests)]);
  check("the camera is on with a live preview during the body commands", seen.length >= 1 && seen.every((x) => x.status === "on" && x.cameraOn && x.video > 0));
  check("the pose model and its runtime load from /models/ on this server", modelRequests.some((u) => u === "/models/pose_landmarker_lite.task") && modelRequests.some((u) => u.endsWith(".wasm")));
  check("nothing is fetched from any other site", external.length === 0, external.slice(0, 3).join(", "));
  check("the test pattern has no person in it, so the camera never decides: the helper buttons answered", seen.every((x) => !x.personSeen));
  const body = await page.evaluate(async () => {
    const live = (await window.__xoworoni.db.sessions.toArray()).filter((s) => s.source === "live").at(-1);
    return live.steps.find((x) => x.stepId === "body").result.raw.commands.map((c) => c.method);
  });
  info("how each body command was answered", body);
  check("the camera is off once the body commands are over", afterFour === false);
  check("the camera was opened once for the four commands, not once per command", (await page.evaluate(() => window.__gumVideo)) === 1);
  check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();

  console.log("\n== B5 camera consent off ==");
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["camera"] });
    await micSpy(c);
    const p = await c.newPage();
    await p.goto(`${base}/p`, { waitUntil: "networkidle" });
    await p.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 60_000 });
    await p.evaluate((id) => window.__xoworoni.db.patients.update(id, { taught: true }), patient);
    await p.evaluate(async (id) => {
      const db = window.__xoworoni.db;
      const g = await db.guardians.where("patientId").equals(id).first();
      await db.consents.add({ id: `consent-test-${Date.now()}`, patientId: id, guardianId: g?.id ?? "g", at: new Date().toISOString().slice(0, 19), action: "change", scopes: { games: true, voice: false, camera: false, share: true, research: false }, prevHash: null, hash: null });
    }, patient);
    await setDemo(p, { currentPatientId: patient, dayOffset: 1, timeOfDay: "real", engines: { camera: true, mic: true, simulateAnimals: false } });
    let state = null;
    await playSession(p, "helper", null, async (pg) => {
      await sleep(pg, 1500);
      if (!state) state = await pg.evaluate(() => ({ preview: !!document.querySelector("[data-camera-status]"), videoRequests: window.__gumVideo }));
    });
    info("consent off", state);
    check("with consent.camera off the camera is never requested and no preview shows", state && !state.preview && state.videoRequests === 0 && (await p.evaluate(() => window.__gumVideo)) === 0);
    await c.close();
  }
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:pose ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
