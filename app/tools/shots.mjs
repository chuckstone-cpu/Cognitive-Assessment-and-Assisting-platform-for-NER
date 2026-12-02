// Screenshot script (01_BUILD_SPEC section 1.3).
// Usage: npm run shots -- <task id>          (from app/, or add --prefix app from the repo root)
// Opens the routes listed for the task and saves PNGs to <repo>/reports/<task id>/.
// It starts its own Vite dev server unless SHOTS_BASE_URL is set.
//
// A shot is: { name, path, width?, height?, scale?, clip?, selector?, before?, fullPage?, fonts?, sliceHeight?, report? }
//   scale: device pixel ratio (2 for a 2x zoom shot); clip: { x, y, width, height } in CSS px
//   selector: screenshot just this element; before: async (page) => {} run before the shutter
//   sliceHeight: save the full page as numbered pieces of this height (name-01.png, ...)
//   report: a function run in the page; whatever it returns is printed
//   fonts: CSS selectors. For each, the script prints the computed font-family and the
//          fonts the browser really used to draw the text (from the DevTools protocol).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = path.resolve(appDir, "..");

const DEFAULT_SIZE = { width: 1280, height: 800 };

const CATEGORIES = ["object", "food", "animal", "place", "scene", "festival", "hazard", "pattern"];

// Runs in the page: counts what the asset gallery shows.
const galleryReport = () => ({
  cells: document.querySelectorAll("[data-asset]").length,
  filesOk: document.querySelectorAll('[data-file-state="ok"]').length,
  flaggedMissingOrUnder20kB: [...document.querySelectorAll("[data-bad]")].map((e) => e.dataset.asset),
  missingBoxes: [...document.querySelectorAll("[data-missing]")].map((e) => e.dataset.packImage),
  categories: [...document.querySelectorAll("[data-category]")].map((e) => e.querySelector("h2").textContent.trim()),
  smallestFile: [...document.querySelectorAll("[data-asset]")]
    .map((e) => [e.dataset.asset, e.querySelector("[data-file-size]").textContent])
    .sort((a, b) => parseInt(a[1].split("·")[1]) - parseInt(b[1].split("·")[1]))[0],
});

const TASKS = {
  A0: [{ name: "home", path: "/", fonts: ['[data-testid="latin-line"]', '[data-testid="as-line"]'] }],
  A1: [
    { name: "assets-all", path: "/dev/assets", fullPage: true, report: galleryReport },
    ...CATEGORIES.map((c) => ({ name: `assets-${c}`, path: `/dev/assets?category=${c}`, fullPage: true, report: galleryReport })),
    { name: "assets-self-test", path: "/dev/assets?category=pattern", selector: "[data-self-test]" },
    { name: "sheet", path: "/dev/assets?view=sheet", sliceHeight: 920 },
  ],
  A2: [
    { name: "components", path: "/dev/components", fullPage: true },
    { name: "gamosa-border-2x", path: "/dev/components", scale: 2, clip: { x: 0, y: 0, width: 1280, height: 60 } },
    { name: "gamosa-border-2x-left-end", path: "/dev/components", scale: 2, clip: { x: 0, y: 0, width: 200, height: 40 } },
    { name: "gamosa-border-2x-right-end", path: "/dev/components", scale: 2, clip: { x: 1080, y: 0, width: 200, height: 40 } },
    { name: "patient-sample-1280x800", path: "/dev/components/patient-sample" },
    { name: "patient-sample-1024x600", path: "/dev/components/patient-sample", width: 1024, height: 600 },
    {
      name: "patient-sample-selected-and-pressed",
      path: "/dev/components/patient-sample",
      before: async (page) => {
        await page.waitForTimeout(600);
        await page.locator("[data-choice]").nth(1).click();
        await page.waitForTimeout(700);
        const b = await page.locator("[data-choice]").nth(2).boundingBox();
        await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await page.mouse.down();
        await page.waitForTimeout(300);
      },
    },
    {
      name: "dialog",
      path: "/dev/components",
      before: async (page) => {
        await page.getByText("Open dialog").click();
        await page.waitForTimeout(300);
      },
    },
  ],
  A3: [
    { name: "home-as", path: "/" },
    {
      name: "home-en-after-reload",
      path: "/",
      // Switches to English, lists any visible string that did not change, then reloads to prove the choice is kept.
      before: async (page) => {
        const texts = () =>
          page.evaluate(() => {
            const out = [];
            const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            for (let n = w.nextNode(); n; n = w.nextNode()) {
              const t = n.nodeValue.trim();
              if (t && n.parentElement.offsetParent !== null) out.push(t);
            }
            return out;
          });
        const as = await texts();
        await page.locator('[data-lang-toggle] button[lang="en"]').click();
        await page.waitForTimeout(200);
        const en = await texts();
        await page.reload({ waitUntil: "networkidle" });
        await page.evaluate(() => document.fonts.ready);
        return {
          stringsOnPage: as.length,
          unchangedAfterToggle: as.filter((t, i) => en[i] === t),
          htmlLangAfterReload: await page.evaluate(() => document.documentElement.lang),
          storedChoice: await page.evaluate(() => localStorage.getItem("xoworoni.lang")),
        };
      },
    },
    {
      name: "credits-dialog",
      path: "/",
      before: async (page) => {
        await page.locator("[data-role-picker] footer button").first().click();
        await page.waitForTimeout(300);
        return page.evaluate(() => {
          const rows = [...document.querySelectorAll("[data-credit]")];
          return {
            rows: rows.length,
            withAuthor: rows.filter((r) => r.children[1].textContent.trim()).length,
            withLicence: rows.filter((r) => r.children[2].textContent.trim()).length,
            withSourceLink: rows.filter((r) => r.children[3].querySelector("a[href^='https://commons.wikimedia.org/']")).length,
          };
        });
      },
    },
    ...[
      "/p", "/p/session", "/p/done", "/p/album",
      "/g/onboarding", "/g", "/g/album", "/g/learn", "/g/learn/L1", "/g/consent",
      "/a", "/a/patient/dhiren", "/a/sync", "/c", "/c/patient/dhiren",
      "/dev/assets", "/dev/components", "/dev/console", "/no-such-page",
    ].map((p) => ({ name: `route${p.replaceAll("/", "_")}`, path: p })),
    ...["/p", "/p/session", "/p/done", "/p/album"].map((p) => ({ name: `route${p.replaceAll("/", "_")}-1024x600`, path: p, width: 1024, height: 600 })),
  ],
  A4: [{ name: "console", path: "/dev/console", fullPage: true }],
  A5: [
    { name: "p-home", path: "/p?state=home" },
    { name: "p-home-1024x600", path: "/p?state=home", width: 1024, height: 600 },
    { name: "p-home-done-today", path: "/p?state=done-today" },
    ...["morning", "midday", "evening"].map((t) => ({
      name: `p-home-${t}`,
      path: "/p?state=home",
      before: async (page) => {
        await page.evaluate((tod) => {
          const raw = localStorage.getItem("xoworoni.demo");
          const cur = raw ? JSON.parse(raw) : { state: {}, version: 0 };
          cur.state.timeOfDay = tod;
          localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
        }, t);
        await page.reload({ waitUntil: "networkidle" });
        await page.waitForSelector("[data-home-picture]");
        await page.waitForTimeout(500);
        return page.locator("[data-home-picture]").getAttribute("data-home-picture");
      },
    })),
    ...["teach1", "teach2", "teach3", "family"].map((s) => ({ name: `p-${s}`, path: `/p?state=${s}` })),
    { name: "intro-body", path: "/p/session?state=intro-body" },
    { name: "intro-body-1024x600", path: "/p/session?state=intro-body", width: 1024, height: 600 },
    { name: "play-body-placeholder", path: "/p/session?state=play-body" },
    { name: "outro-body", path: "/p/session?state=outro-body" },
    { name: "outro-body-1024x600", path: "/p/session?state=outro-body", width: 1024, height: 600 },
    { name: "leave", path: "/p/session?state=leave" },
    { name: "rest", path: "/p/session?state=rest" },
    { name: "rest-1024x600", path: "/p/session?state=rest", width: 1024, height: 600 },
    { name: "p-done", path: "/p/done" },
    { name: "p-done-1024x600", path: "/p/done", width: 1024, height: 600 },
  ],
  A6: [
    { name: "learn-single", path: "/p/session?state=learn-show" },
    { name: "learn-single-1024x600", path: "/p/session?state=learn-show", width: 1024, height: 600 },
    { name: "learn-all-four", path: "/p/session?state=learn-all" },
    { name: "learn-all-four-1024x600", path: "/p/session?state=learn-all", width: 1024, height: 600 },
    { name: "recall-empty", path: "/p/session?state=recall" },
    { name: "recall-three-selected", path: "/p/session?state=recall-3" },
    { name: "recall-empty-1024x600-page1", path: "/p/session?state=recall", width: 1024, height: 600 },
    { name: "recall-three-selected-1024x600-page1", path: "/p/session?state=recall-3", width: 1024, height: 600 },
    { name: "recall-S3-three-selected", path: "/p/session?state=recall-3&set=S3" },
  ],
  A7: [
    ...["J1", "J2", "J3", "J4", "J5", "J6", "J7", "J8"].map((j) => ({ name: `judgment-${j}`, path: `/p/session?state=judgment&scenario=${j}` })),
    { name: "judgment-J1-prompt", path: "/p/session?state=judgment-prompt&scenario=J1" },
    { name: "judgment-J1-1024x600", path: "/p/session?state=judgment&scenario=J1", width: 1024, height: 600 },
    { name: "judgment-J4-1024x600", path: "/p/session?state=judgment&scenario=J4", width: 1024, height: 600 },
    { name: "judgment-J1-prompt-1024x600", path: "/p/session?state=judgment-prompt&scenario=J1", width: 1024, height: 600 },
  ],
  A8: [
    { name: "drum-demo", path: "/p/session?state=drum-demo" },
    { name: "drum-play", path: "/p/session?state=drum-play" },
    { name: "drum-demo-1024x600", path: "/p/session?state=drum-demo", width: 1024, height: 600 },
    { name: "drum-play-1024x600", path: "/p/session?state=drum-play", width: 1024, height: 600 },
  ],
  A9: [
    { name: "drawing-target-and-empty", path: "/p/session?state=drawing" },
    { name: "drawing-first-dot-ringed", path: "/p/session?state=drawing-pending" },
    { name: "drawing-half", path: "/p/session?state=drawing-half" },
    { name: "drawing-complete-cube", path: "/p/session?state=drawing-cube" },
    { name: "drawing-house-practice", path: "/p/session?state=drawing&pattern=house" },
    { name: "drawing-target-and-empty-1024x600", path: "/p/session?state=drawing", width: 1024, height: 600 },
    { name: "drawing-complete-cube-1024x600", path: "/p/session?state=drawing-cube", width: 1024, height: 600 },
  ],
  A10: [
    { name: "figure-with-command", path: "/p/session?state=body-figure" },
    { name: "figure-with-command-1024x600", path: "/p/session?state=body-figure", width: 1024, height: 600 },
    { name: "figure-debug-overlay", path: "/dev/components?hits=1", selector: "[data-body-figure-demo]" },
    { name: "helper-button-command", path: "/p/session?state=body-helper" },
    { name: "helper-button-command-1024x600", path: "/p/session?state=body-helper", width: 1024, height: 600 },
  ],
  A11: [
    { name: "game6-cue", path: "/p/session?state=language-cue" },
    { name: "game6-listening", path: "/p/session?state=language-listening" },
    { name: "game6-cue-1024x600", path: "/p/session?state=language-cue", width: 1024, height: 600 },
    { name: "game6-listening-1024x600", path: "/p/session?state=language-listening", width: 1024, height: 600 },
    { name: "p-done", path: "/p/done" },
    { name: "p-after-completion", path: "/p?state=done-today" },
  ],
  A12: [
    { name: "album-list", path: "/p/album" },
    { name: "album-list-1024x600", path: "/p/album", width: 1024, height: 600 },
    { name: "album-home-picture", path: "/p/album?album=album.home&i=0" },
    { name: "album-bihu-picture", path: "/p/album?album=album.bihu&i=1" },
    { name: "album-food-picture", path: "/p/album?album=album.food&i=1" },
    { name: "album-places-picture", path: "/p/album?album=album.places&i=2" },
    { name: "album-places-ferry-square", path: "/p/album?album=album.places&i=4" },
    { name: "album-bihu-picture-1024x600", path: "/p/album?album=album.bihu&i=1", width: 1024, height: 600 },
  ],
  A13: [
    ...[1, 2, 3, 4, 5].map((n) => ({ name: `onboarding-step${n}`, path: `/g/onboarding?step=${n}`, fullPage: true })),
    {
      name: "consent-two-ledger-rows",
      path: "/g/consent",
      fullPage: true,
      before: async (page) => {
        await page.evaluate(async () => {
          const db = window.__xoworoni.db;
          const base = { patientId: "joymoti", guardianId: "pallabi", prevHash: null, hash: null };
          await db.consents.add({ ...base, id: "shot-1", at: "2026-12-02T09:30:00", action: "grant", scopes: { games: true, voice: true, camera: true, share: true, research: false }, signature: "drawn", signedName: "Pallabi Bora" });
          await db.consents.add({ ...base, id: "shot-2", at: "2026-12-02T09:41:00", action: "change", scopes: { games: true, voice: false, camera: true, share: true, research: false } });
        });
        await page.waitForSelector("[data-ledger-row='change']");
        return page.evaluate(() => document.querySelectorAll("[data-ledger-row]").length);
      },
    },
  ],
  A14: [
    ...[
      ["joymoti", "steady"],
      ["bina", "watch"],
      ["dhiren", "referred"],
    ].map(([id, state]) => ({
      name: `guardian-home-${id}-${state}`,
      path: "/g",
      fullPage: true,
      before: async (page) => {
        await page.evaluate((pid) => {
          const cur = JSON.parse(localStorage.getItem("xoworoni.demo") ?? '{"state":{},"version":0}');
          cur.state.currentPatientId = pid;
          localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
        }, id);
        await page.reload({ waitUntil: "networkidle" });
        await page.waitForSelector("[data-plain-state]");
        return page.locator("[data-plain-state]").getAttribute("data-plain-state");
      },
    })),
    { name: "family-album-empty", path: "/g/album" },
    {
      name: "family-album-one-photo",
      path: "/g/album",
      before: async (page) => {
        await page.setInputFiles("[data-photo-input]", path.join(appDir, "public/packs/assam/img/japi.jpg"));
        await page.waitForSelector("[data-photo-draft]");
        await page.fill("#who", "Test photo");
        await page.locator("[data-photo-draft] button").first().click();
        await page.waitForSelector("[data-family-photos='1']");
        await page.waitForTimeout(300);
      },
    },
    { name: "lessons-list", path: "/g/learn", fullPage: true },
    { name: "lesson-L2", path: "/g/learn/L2", fullPage: true },
    ...[
      ["s1-larger-text", "largerText", "/p?state=home"],
      ["s2-larger-pictures", "largerPictures", "/p/session?state=learn-all"],
      ["s3-high-contrast", "highContrast", "/p?state=home"],
      ["s4-slower-speech", "slowerSpeech", "/p?state=home"],
      ["s5-louder-vibrate", "louderVibrate", "/p?state=home"],
      ["s6-left-handed", "leftHanded", "/p?state=home"],
      ["s7-no-camera-mic", "noCameraMic", "/p/album?album=album.home&i=0"],
    ].flatMap(([name, key, url]) =>
      ["before", "after"].map((when) => ({
        name: `${name}-${when}`,
        path: url,
        before: async (page) => {
          await page.evaluate(
            ([k, on]) => {
              const s = { largerText: false, largerPictures: false, highContrast: false, slowerSpeech: false, louderVibrate: false, leftHanded: false, noCameraMic: false };
              if (on) s[k] = true;
              return window.__xoworoni.db.patients.update("joymoti", { settings: s });
            },
            [key, when === "after"],
          );
          await page.reload({ waitUntil: "networkidle" });
          await page.waitForFunction(() => [...document.querySelectorAll("[data-patient-shell]")].some((e) => e.checkVisibility()));
          await page.waitForTimeout(700);
        },
      })),
    ),
    {
      name: "s1-s2-s3-together-recall-1024x600",
      path: "/p/session?state=recall-3",
      width: 1024,
      height: 600,
      before: async (page) => {
        await page.evaluate(() =>
          window.__xoworoni.db.patients.update("joymoti", {
            settings: { largerText: true, largerPictures: true, highContrast: true, slowerSpeech: false, louderVibrate: false, leftHanded: false, noCameraMic: false },
          }),
        );
        await page.reload({ waitUntil: "networkidle" });
        await page.waitForFunction(() => [...document.querySelectorAll("[data-patient-shell]")].some((e) => e.checkVisibility()));
        await page.waitForTimeout(700);
      },
    },
  ],
  A15: [
    { name: "asha-alerts-390x844", path: "/a", width: 390, height: 844, fullPage: true },
    { name: "asha-alerts-1280x800", path: "/a", fullPage: true },
    { name: "asha-alert-detail-390x844", path: "/a/patient/dhiren", width: 390, height: 844, fullPage: true },
    {
      name: "asha-visited-question-390x844",
      path: "/a",
      width: 390,
      height: 844,
      before: async (page) => {
        await page.waitForSelector("[data-alert='bina']");
        await page.locator("[data-alert='bina'] button").nth(1).click();
        await page.waitForSelector("[data-outcomes]");
      },
    },
    { name: "sync-before-collect", path: "/a/sync", fullPage: true },
    {
      name: "sync-after-collect-no-signal",
      path: "/a/sync",
      fullPage: true,
      before: async (page) => {
        await page.evaluate(() => {
          const cur = JSON.parse(localStorage.getItem("xoworoni.demo") ?? '{"state":{},"version":0}');
          cur.state.network = { village: false, asha4g: false, phc: false };
          localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
        });
        await page.reload({ waitUntil: "networkidle" });
        await page.waitForSelector("[data-column=tablet] [data-bundle]");
        await page.locator("[data-collect]").click();
        await page.waitForFunction(() => document.querySelectorAll("[data-column=asha] [data-bundle]").length === 3, null, { timeout: 15_000 });
        await page.waitForTimeout(600);
      },
    },
    {
      name: "sync-after-deliver",
      path: "/a/sync",
      fullPage: true,
      before: async (page) => {
        await page.waitForSelector("[data-column=tablet] [data-bundle]");
        await page.locator("[data-collect]").click();
        await page.waitForFunction(() => document.querySelectorAll("[data-column=asha] [data-bundle]").length === 3, null, { timeout: 15_000 });
        await page.locator("[data-deliver]").click();
        await page.waitForFunction(() => document.querySelectorAll("[data-column=clinic] [data-bundle]").length === 3, null, { timeout: 15_000 });
        await page.waitForTimeout(600);
      },
    },
    { name: "sync-390x844", path: "/a/sync", width: 390, height: 844, fullPage: true },
    {
      name: "sync-envelope-dialog",
      path: "/a/sync",
      before: async (page) => {
        await page.waitForSelector("[data-column=tablet] [data-bundle]");
        await page.locator("button", { hasText: /Open a bundle/ }).click();
        await page.waitForSelector("[data-envelope]");
      },
    },
  ],
  A16: [
    { name: "clinic-list", path: "/c", fullPage: true },
    ...["overview", "domains", "voice", "record"].map((t) => ({ name: `dhiren-${t}`, path: `/c/patient/dhiren?tab=${t}`, fullPage: true })),
    { name: "rupali-voice", path: "/c/patient/rupali?tab=voice", fullPage: true },
  ],
  A17: [
    { name: "portrait-home", path: "/p?state=home", width: 800, height: 1280 },
    { name: "portrait-learn-all", path: "/p/session?state=learn-all", width: 800, height: 1280 },
    { name: "portrait-recall", path: "/p/session?state=recall-3", width: 800, height: 1280 },
    { name: "portrait-judgment", path: "/p/session?state=judgment&scenario=J1", width: 800, height: 1280 },
    { name: "portrait-drawing", path: "/p/session?state=drawing-cube", width: 800, height: 1280 },
    { name: "portrait-album", path: "/p/album?album=album.bihu&i=0", width: 800, height: 1280 },
    { name: "1024x600-home", path: "/p?state=home", width: 1024, height: 600 },
    { name: "1024x600-judgment", path: "/p/session?state=judgment&scenario=J1", width: 1024, height: 600 },
  ],
};


const taskId = process.argv[2];
if (!taskId || !TASKS[taskId]) {
  console.error(`Usage: npm run shots -- <task id>. Known task ids: ${Object.keys(TASKS).join(", ")}`);
  process.exit(1);
}

async function startServer() {
  if (process.env.SHOTS_BASE_URL) return { baseUrl: process.env.SHOTS_BASE_URL.replace(/\/$/, ""), close: async () => {} };
  const { createServer } = await import("vite");
  const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5199, strictPort: false } });
  await server.listen();
  const baseUrl = server.resolvedUrls.local[0].replace(/\/$/, "");
  return { baseUrl, close: () => server.close() };
}

async function usedFonts(page, selector) {
  const computed = await page.$eval(selector, (el) => getComputedStyle(el).fontFamily);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const { root } = await cdp.send("DOM.getDocument");
  const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
  const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
  await cdp.detach();
  return { computed, used: fonts.map((f) => `${f.familyName} (${f.glyphCount} glyphs, ${f.isCustomFont ? "web font" : "system font"})`) };
}

const outDir = path.join(repoDir, "reports", taskId);
await mkdir(outDir, { recursive: true });

const server = await startServer();
const browser = await chromium.launch();
let problems = 0;

try {
  for (const shot of TASKS[taskId]) {
    const size = { width: shot.width ?? DEFAULT_SIZE.width, height: shot.height ?? DEFAULT_SIZE.height };
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: shot.scale ?? 1 });
    const page = await context.newPage();
    const errors = [];
    page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
    page.on("pageerror", (err) => errors.push(String(err)));

    await page.goto(server.baseUrl + shot.path, { waitUntil: "networkidle" });
    // Patient screens appear once the (first-run seeded) database has answered.
    if (shot.path.startsWith("/p")) {
      await page.waitForFunction(() => [...document.querySelectorAll("[data-patient-shell]")].some((e) => e.checkVisibility()), null, { timeout: 30_000 });
      await page.waitForTimeout(700);
    }
    if (shot.path.startsWith("/g") || shot.path.startsWith("/a") || shot.path.startsWith("/c")) {
      await page.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 30_000 });
      await page.waitForSelector("[data-role-shell] main *", { timeout: 15_000 });
      await page.waitForTimeout(600);
    }
    if (shot.path.startsWith("/dev/console")) {
      await page.waitForFunction(() => document.querySelector('[data-count="patients"]')?.textContent === "5", null, { timeout: 30_000 });
      await page.waitForSelector("[data-summary-row]");
    }
    await page.evaluate(() => document.fonts.ready);
    // Lazy pictures below the fold would otherwise be blank in a full-page shot.
    await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = "eager")));
    // Every picture decoded and every file check finished before the shutter.
    await page.waitForFunction(
      () => [...document.images].every((i) => i.complete) && !document.querySelector('[data-file-state="loading"]'),
      null,
      { timeout: 120_000 },
    );

    if (shot.before) {
      const found = await shot.before(page);
      if (found !== undefined) console.log(`  before: ${JSON.stringify(found)}`);
    }

    const rel = (f) => path.relative(repoDir, f).replaceAll("\\", "/");
    if (shot.sliceHeight) {
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      const count = Math.ceil(total / shot.sliceHeight);
      for (let i = 0; i < count; i++) {
        const file = path.join(outDir, `${shot.name}-${String(i + 1).padStart(2, "0")}.png`);
        const y = i * shot.sliceHeight;
        await page.screenshot({ path: file, fullPage: true, clip: { x: 0, y, width: size.width, height: Math.min(shot.sliceHeight, total - y) } });
        console.log(`saved ${rel(file)}  (${shot.path}, piece ${i + 1} of ${count})`);
      }
    } else if (shot.selector) {
      const file = path.join(outDir, `${shot.name}.png`);
      await page.locator(shot.selector).screenshot({ path: file });
      console.log(`saved ${rel(file)}  (${shot.path}, element ${shot.selector})`);
    } else {
      const file = path.join(outDir, `${shot.name}.png`);
      await page.screenshot({ path: file, fullPage: shot.fullPage ?? false, ...(shot.clip ? { clip: shot.clip } : {}) });
      console.log(`saved ${rel(file)}  (${shot.path} at ${size.width}x${size.height}${shot.fullPage ? ", full page" : ""})`);
    }
    if (shot.report) console.log(`  report: ${JSON.stringify(await page.evaluate(shot.report))}`);

    for (const selector of shot.fonts ?? []) {
      const { computed, used } = await usedFonts(page, selector);
      console.log(`  font ${selector}`);
      console.log(`    computed font-family: ${computed}`);
      console.log(`    drawn with: ${used.join("; ") || "(no text)"}`);
    }

    if (errors.length) {
      problems += errors.length;
      for (const e of errors) console.log(`  CONSOLE ERROR: ${e}`);
    } else {
      console.log("  console errors: none");
    }
    await context.close();
  }
} finally {
  await browser.close();
  await server.close();
}

process.exit(problems ? 1 : 0);
