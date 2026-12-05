// Task B3: voice measurements in game 6 and the album, in a real browser with a synthetic voice as the microphone.
//   npm run test:voice
// Consent on (fake microphone), microphone denied, consent off, and the album talk button.

import path from "node:path";
import { fileURLToPath } from "node:url";
import fs0 from "node:fs";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5196, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const os = await import("node:os");
const wavPath = path.join(os.tmpdir(), "xoworoni-test-voice.wav");
writeVoiceWav(wavPath);
const browser = await chromium.launch({
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-audio-capture=${wavPath}`,
    "--autoplay-policy=no-user-gesture-required",
  ],
});

/**
 * A synthetic voice: harmonics of a 150 Hz pitch with a slow 5 Hz wobble, spoken as 450 ms "words" with 550 ms
 * of quiet between them, for 60 seconds. 16-bit mono WAV at 48 kHz. Not a person: no real voice is ever used.
 */
function writeVoiceWav(file) {
  const rate = 48_000;
  const n = rate * 60;
  const data = Buffer.alloc(n * 2);
  let phase = 0;
  let seed = 1;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 0.004;
  for (let i = 0; i < n; i++) {
    const t = i / rate;
    const f0 = 150 * (1 + 0.01 * Math.sin(2 * Math.PI * 5 * t));
    phase += f0 / rate;
    const inWord = t % 1 < 0.45;
    const env = inWord ? Math.min(1, (t % 1) / 0.02, (0.45 - (t % 1)) / 0.02) : 0;
    let v = 0;
    for (let h = 1; h <= 5; h++) v += Math.sin(2 * Math.PI * h * phase) / h;
    const sample = Math.max(-1, Math.min(1, 0.25 * env * v + noise()));
    data.writeInt16LE(Math.round(sample * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  fs0.writeFileSync(file, Buffer.concat([header, data]));
}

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
const shotsDir = path.join(appDir, "..", "reports", "B3");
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
async function playSession(page, mode = "helper", onLanguage = null) {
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
    md.getUserMedia = (c) => {
      // Only microphone requests count here (the body game can open the camera, task B5; it is off in this test).
      if (c?.audio) window.__gum++;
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
        scopes: { games: true, voice, camera: false, share: true, research: false },
        prevHash: null,
        hash: null,
      });
    },
    { id: patient, voice },
  );
}

async function voiceRows(page, patient) {
  await page.goto(`${base}/c/patient/${patient}?tab=voice`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-voice-chart] .recharts-line", { timeout: 30_000 });
  await sleep(page, 600);
  return Number(await page.locator("[data-voice-points]").first().getAttribute("data-voice-points"));
}

try {
  const patient = "joymoti";
  const domains = ["f0SdSemitones", "jitterPct", "shimmerPct", "hnrDb", "pauseCount", "pauseMeanS", "pauseTotalS", "articulationRate"];

  // ---- Setup: fresh seed, teaching done, voice consent given (as at the end of onboarding). ----
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["microphone"] });
  await micSpy(ctx);
  const page = await ctx.newPage();
  page.on("console", (m) => m.type() === "error" && !m.text().startsWith("INFO: Created TensorFlow Lite XNNPACK delegate") && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${base}/dev/console`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-count="patients"]')?.textContent === "5", null, { timeout: 30_000 });
  await page.getByText("Seed demo data").click();
  await page.waitForFunction(
    () => !document.body.innerText.includes("Working:") && document.querySelector("[data-fingerprint]")?.textContent?.length === 64,
    null,
    { timeout: 60_000 },
  );
  await page.evaluate((id) => window.__xoworoni.db.patients.update(id, { taught: true }), patient);
  await setConsent(page, patient, true);
  await setDemo(page, { currentPatientId: patient, dayOffset: 0, timeOfDay: "real", engines: { camera: false, mic: true, simulateAnimals: false } });

  console.log("\n== B3 consent on, microphone working (synthetic voice) ==");
  const before = await voiceRows(page, patient);
  info("clinic voice points before", before);
  let live = null;
  await playSession(page, "mic", async (p) => {
    await p.waitForFunction(() => Number(document.querySelector("[data-pitch-trace]")?.dataset.voiced ?? 0) > 110, null, { timeout: 20_000 });
    live = await p.evaluate(() => ({
      status: document.querySelector("[data-mic-status]")?.dataset.micStatus,
      ring: !!document.querySelector("[data-level-ring]"),
      voicedInTrace: Number(document.querySelector("[data-pitch-trace]").dataset.voiced),
      gum: window.__gum,
    }));
    await p.screenshot({ path: path.join(shotsDir, "01-game6-live-ring-and-pitch.png") });
  });
  info("game 6 while listening", live);
  check(
    "the microphone is used with consent: live level ring and pitch trace for the helper",
    live?.status === "listening" && live.ring && live.voicedInTrace > 110 && live.gum === 1,
  );
  const on = await lastSession(page);
  info("language result (numbers only)", {
    mic: on.raw.mic,
    micCount: on.raw.micCount,
    helperCount: on.raw.helperCount,
    score: on.raw.score,
    endedBy: on.raw.endedBy,
    voice: on.raw.voice,
  });
  check("speech bursts count the names: eight words end the game", on.raw.micCount >= 8 && on.raw.score === 8 && on.raw.endedBy === "eight" && on.score === 8);
  check(
    "the voice numbers are stored for the session",
    !!on.acoustic && on.acoustic.source === "game" && domains.every((k) => Number.isFinite(on.acoustic[k])),
    JSON.stringify(on.acoustic),
  );
  check("the synthetic voice's pitch is found (150 Hz)", Math.abs(on.raw.voice.f0MedianHz - 150) <= 3, `${on.raw.voice.f0MedianHz} Hz`);
  // The ASHA collects and delivers (task C3): only then does the clinic see the session.
  await page.evaluate(async () => {
    const { collectBundles, deliverBundles } = await import("/src/data/index.ts");
    await collectBundles();
    await deliverBundles();
  });
  const after = await voiceRows(page, patient);
  info("clinic voice points after", after);
  check("the clinic voice tab gains a point", after === before + 1);
  await page.screenshot({ path: path.join(shotsDir, "02-clinic-voice-tab.png"), fullPage: true });

  console.log("\n== B3 album talk button ==");
  await page.goto(`${base}/p/album`, { waitUntil: "networkidle" });
  await page.waitForSelector("[data-choice]");
  await sleep(page, 700);
  await clickIn(page, "[data-choice]", 0);
  await waitScreen(page, "album-view");
  await sleep(page, 700);
  const talk = page.locator("[data-screen=album-view] button").filter({ has: page.locator("svg.lucide-mic") });
  const albumBefore = await page.evaluate(async () => (await window.__xoworoni.db.acoustics.toArray()).filter((a) => a.source === "album").length);
  await talk.click();
  await sleep(page, 3500);
  await talk.click();
  await sleep(page, 800);
  const albumRows = await page.evaluate(async () => (await window.__xoworoni.db.acoustics.toArray()).filter((a) => a.source === "album"));
  info(
    "album voice rows",
    albumRows.map((r) => ({ jitter: r.jitterPct, shimmer: r.shimmerPct, pauses: r.pauseCount })),
  );
  check("talking in the album stores voice numbers (kept out of the game trend)", albumRows.length === albumBefore + 1);
  check("the album talk does not add a point to the clinic voice trend", (await voiceRows(page, patient)) === after);

  const blobs = await audioInDb(page);
  check("no audio, Blob or byte array is stored anywhere in the database", blobs.length === 0, blobs.slice(0, 3).join(", "));
  check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
  await ctx.close();

  console.log("\n== B3 microphone permission denied ==");
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await micSpy(c, true);
    const p = await c.newPage();
    await p.goto(`${base}/p`, { waitUntil: "networkidle" });
    await p.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 60_000 });
    await p.evaluate((id) => window.__xoworoni.db.patients.update(id, { taught: true }), patient);
    await setConsent(p, patient, true);
    await setDemo(p, { currentPatientId: patient, dayOffset: 1, timeOfDay: "real", engines: { camera: false, mic: true, simulateAnimals: false } });
    let status = null;
    await playSession(p, "helper", async (pg) => {
      await pg.waitForFunction(() => document.querySelector("[data-mic-status]")?.dataset.micStatus === "denied", null, { timeout: 10_000 });
      status = await pg.evaluate(() => ({
        status: document.querySelector("[data-mic-status]").dataset.micStatus,
        gum: window.__gum,
        trace: !!document.querySelector("[data-pitch-trace]"),
      }));
      await pg.screenshot({ path: path.join(shotsDir, "03-game6-mic-denied-helper.png") });
    });
    const denied = await lastSession(p);
    info("denied", { live: status, mic: denied.raw.mic, helperCount: denied.raw.helperCount, score: denied.raw.score, acoustic: denied.acoustic });
    check(
      "with the microphone denied, game 6 still works with the helper counter",
      status?.status === "denied" && denied.raw.helperCount === 8 && denied.raw.score === 8 && !denied.acoustic,
    );
    await c.close();
  }

  console.log("\n== B3 voice consent off ==");
  {
    const c = await browser.newContext({ viewport: { width: 1280, height: 800 }, permissions: ["microphone"] });
    await micSpy(c);
    const p = await c.newPage();
    await p.goto(`${base}/p`, { waitUntil: "networkidle" });
    await p.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 60_000 });
    await p.evaluate((id) => window.__xoworoni.db.patients.update(id, { taught: true }), patient);
    await setConsent(p, patient, false);
    await setDemo(p, { currentPatientId: patient, dayOffset: 2, timeOfDay: "real", engines: { camera: false, mic: true, simulateAnimals: false } });
    let seen = null;
    await playSession(p, "helper", async (pg) => {
      await sleep(pg, 1500);
      seen = await pg.evaluate(() => ({ status: document.querySelector("[data-mic-status]")?.dataset.micStatus, gum: window.__gum }));
    });
    // The album's talk button too.
    await p.goto(`${base}/p/album`, { waitUntil: "networkidle" });
    await p.waitForSelector("[data-choice]");
    await sleep(p, 700);
    await clickIn(p, "[data-choice]", 0);
    await waitScreen(p, "album-view");
    await sleep(p, 700);
    const t = p.locator("[data-screen=album-view] button").filter({ has: p.locator("svg.lucide-mic") });
    await t.click();
    await sleep(p, 1500);
    await t.click();
    const gumTotal = await p.evaluate(() => window.__gum);
    const off = await lastSession(p);
    info("consent off", { live: seen, mic: off.raw.mic, getUserMediaCallsOnAlbumPage: gumTotal, acoustic: off.acoustic });
    check(
      "with consent.voice off the microphone is never requested (getUserMedia calls: 0, game and album)",
      seen?.gum === 0 && seen.status === "off" && gumTotal === 0 && !off.acoustic,
    );
    await c.close();
  }
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:voice ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
