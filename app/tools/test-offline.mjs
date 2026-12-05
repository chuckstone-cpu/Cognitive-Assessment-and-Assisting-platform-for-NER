// Tasks A17 and C5: the demo walkthrough (01_BUILD_SPEC section 11) with the network off.
//   npm run build && npm run test:offline
// Serves the production build, loads it once online (the service worker precaches everything), then turns the
// network off and walks every demo step through the real UI. Numbered screenshots go to reports/<task>/
// (REPORT_TASK, default C5, the final walkthrough; the Phase A run kept its own in reports/A17/).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { preview } from "vite";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const reportTask = process.env.REPORT_TASK ?? "C5";
const outDir = path.resolve(appDir, "..", "reports", reportTask);
await mkdir(outDir, { recursive: true });

const server = await preview({ root: appDir, preview: { port: 4183, strictPort: false }, logLevel: "error" });
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const failedRequests = [];
const consoleErrors = [];
page.on("requestfailed", (r) => failedRequests.push(`${r.url()} ${r.failure()?.errorText}`));
page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text()));

let n = 0;
const brokenPictures = [];
async function shot(name) {
  await page.waitForTimeout(500);
  await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 30_000 }).catch(() => undefined);
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.checkVisibility() && i.naturalWidth === 0).map((i) => i.src));
  brokenPictures.push(...broken);
  n++;
  const file = path.join(outDir, `${String(n).padStart(2, "0")}-${name}.png`);
  await page.screenshot({ path: file });
  console.log(`saved reports/${reportTask}/${path.basename(file)}${broken.length ? `  BROKEN PICTURES: ${broken.join(", ")}` : ""}`);
}
const sleep = (ms) => page.waitForTimeout(ms);
const visibleShell = `[...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility())`;
async function screen() {
  return page.evaluate(() => {
    const el = [...document.querySelectorAll("[data-screen]")].find((e) => e.checkVisibility());
    return el ? { screen: el.dataset.screen, step: el.dataset.step ?? el.closest("[data-step]")?.dataset.step ?? null } : { screen: null };
  });
}
async function waitScreen(name, timeout = 30_000) {
  await page.waitForFunction((s) => [...document.querySelectorAll("[data-screen]")].some((e) => e.dataset.screen === s && e.checkVisibility()), name, { timeout });
  await sleep(650);
}
async function clickIn(selector, index = 0) {
  const box = await page.evaluate(
    ([sel, i, shell]) => {
      const el = [...eval(shell).querySelectorAll(sel)][i];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    },
    [selector, index, visibleShell],
  );
  if (!box) throw new Error(`not found: ${selector}`);
  await page.mouse.click(box.x, box.y);
}
const clickMain = () => clickIn("footer > div:last-child button");
const press = async (locator) => {
  await sleep(700);
  await locator.click();
};

try {
  // ---- First load, online: the service worker installs and precaches. ----
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  const sw = await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.ready;
    return !!reg.active;
  });
  await page.reload({ waitUntil: "networkidle" });
  const cached = await page.evaluate(async () => {
    const names = await caches.keys();
    let images = 0;
    for (const nme of names) {
      const keys = await (await caches.open(nme)).keys();
      images += keys.filter((k) => k.url.includes("/packs/assam/img/")).length;
    }
    return { controlled: !!navigator.serviceWorker.controller, images };
  });
  console.log(`INFO  service worker active: ${sw}; page controlled: ${cached.controlled}; pack pictures in the cache: ${cached.images}`);
  check("the service worker precaches the app and all 90 pictures on first load", sw && cached.controlled && cached.images >= 90, `${cached.images} pictures`);

  // ---- Network off from here on. ----
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" });
  await page.waitForSelector("[data-role-picker]");
  await page.waitForFunction(() => document.querySelector("[data-offline]"));
  await shot("role-picker-offline");
  check("the OFFLINE chip appears when the network is off", (await page.locator("[data-offline]").count()) === 1);

  // B5: the pose model and its runtime come from the service worker cache with the network off.
  const models = await page.evaluate(async () => {
    const size = async (u) => {
      const r = await fetch(u);
      return r.ok ? (await r.arrayBuffer()).byteLength : 0;
    };
    return { model: await size("/models/pose_landmarker_lite.task"), wasm: await size("/models/wasm/vision_wasm_internal.wasm"), loader: await size("/models/wasm/vision_wasm_internal.js") };
  });
  console.log(`INFO  pose model files read offline (bytes): ${JSON.stringify(models)}`);
  check("the pose model and its runtime load from /models/ offline", models.model > 5_000_000 && models.wasm > 10_000_000 && models.loader > 100_000);

  // 1. Role picker: English and back.
  await press(page.locator('[data-lang-toggle] button[lang="en"]'));
  await shot("role-picker-english");
  await press(page.locator('[data-lang-toggle] button[lang="as"]'));

  // 2. Family: onboarding and consent.
  await press(page.locator("[data-role-card='role.guardian']"));
  await page.waitForSelector("[data-onboarding-step='1']");
  await shot("onboarding-step1");
  const cont = () => press(page.locator("[data-onboarding-step] > div:last-child button").last());
  await cont();
  await page.waitForSelector("[data-onboarding-step='2']");
  await press(page.locator("[data-field=abha] button").first());
  await shot("onboarding-step2");
  await cont();
  await page.waitForSelector("[data-onboarding-step='3']");
  await cont();
  await page.waitForSelector("[data-onboarding-step='4']");
  await shot("onboarding-step4");
  await cont();
  await page.waitForSelector("[data-onboarding-step='5']");
  await page.fill("#typedName", "Pallabi Bora");
  await page.fill("#otp", "123456");
  await shot("onboarding-step5");
  await cont();
  await page.waitForURL(/\/g$/);
  await page.waitForSelector("[data-plain-state]");
  await shot("guardian-home");
  check("family onboarding and consent complete offline", true);

  // 3. Patient: teaching, all six games, finish, album.
  await page.goto(`${base}/p`, { waitUntil: "load" });
  await waitScreen("teach1");
  await shot("patient-teaching");
  await page.mouse.click(80, 84);
  await waitScreen("teach2");
  await clickIn("[data-choice]");
  await waitScreen("teach3");
  await clickMain();
  await waitScreen("home");
  await shot("patient-home");
  await clickMain();
  const shotsWanted = { "learn-tap": "game1-memory-learn", "body-figure": "game2-body", "drum-play": "game3-drum", drawing: "game4-drawing", judgment: "game5-judgment", recall: "game1-memory-recall", "language-cue": "game6-animal-names" };
  const order = [];
  for (let guard = 0; guard < 80 && !page.url().endsWith("/p/done"); guard++) {
    await page.waitForFunction(() => [...document.querySelectorAll("[data-screen]")].some((e) => e.checkVisibility()) || location.pathname === "/p/done", null, { timeout: 30_000 });
    if (page.url().endsWith("/p/done")) break;
    await sleep(650);
    const s = await screen();
    if (shotsWanted[s.screen]) {
      await shot(shotsWanted[s.screen]);
      delete shotsWanted[s.screen];
    }
    if (s.screen === "done") break;
    if (s.screen === "intro") {
      order.push(s.step);
      await clickMain();
    } else if (s.screen === "learn-show" || s.screen === "drum-demo") {
      await sleep(1000);
    } else if (s.screen === "learn-tap") {
      for (let i = 0; i < 4; i++) {
        await clickIn("[data-choice]", i);
        await sleep(250);
      }
      await sleep(300);
      await clickMain();
    } else if (s.screen === "body-helper") {
      await clickIn("[data-helper-strip] button", 0);
    } else if (s.screen === "body-figure") {
      const b = await page.evaluate(() => {
        const r = document.querySelector("[data-body-figure]").getBoundingClientRect();
        return { x: r.x + (173 / 300) * r.width, y: r.y + (365 / 520) * r.height };
      });
      await page.mouse.click(b.x, b.y);
      await sleep(800);
    } else if (s.screen === "drum-play") {
      for (let i = 0; i < 6; i++) {
        await clickIn(`[data-pad="${i % 2 ? "right" : "left"}"]`);
        await sleep(600);
      }
      await clickMain();
    } else if (s.screen === "drawing") {
      await clickMain();
    } else if (s.screen === "judgment") {
      await page.waitForSelector('[data-screen=judgment][data-active="true"]', { timeout: 15_000 });
      await sleep(600);
      await clickIn('[data-kind="key"] [data-choice]');
      await sleep(250);
      await clickIn('[data-kind="extra"] [data-choice]');
      await sleep(250);
      await clickMain();
    } else if (s.screen === "recall") {
      for (let i = 0; i < 3; i++) {
        await clickIn("[data-choice]", i);
        await sleep(250);
      }
      await clickMain();
    } else if (s.screen === "language-cue" || s.screen === "language-listening") {
      for (let i = 0; i < 8; i++) {
        await clickIn("[data-helper-strip] button", 0);
        await sleep(300);
      }
    } else if (s.screen === "outro") {
      await clickMain();
    } else {
      throw new Error(`unexpected screen ${JSON.stringify(s)}`);
    }
  }
  await page.waitForURL(/\/p\/done$/);
  await waitScreen("done");
  await shot("patient-done");
  check("all six games played start to finish offline, in the fixed order", JSON.stringify(order) === JSON.stringify(["memoryLearn", "body", "praxis", "drawing", "judgment", "memoryRecall", "language"]), order.join(", "));
  await clickMain();
  await waitScreen("album-list");
  await clickIn("[data-choice]", 1);
  await waitScreen("album-view");
  await shot("album-picture");
  check("the album opens offline", true);

  // 4. ASHA: three alerts, open one, carry the data.
  await page.goto(`${base}/a`, { waitUntil: "load" });
  await page.waitForSelector("[data-alert]");
  await shot("asha-alerts");
  const alerts = await page.locator("[data-alert]").count();
  await press(page.locator("[data-alert='dhiren'] button").first());
  await page.waitForSelector("[data-alert-detail]");
  await shot("asha-alert-detail");
  await page.goto(`${base}/a/sync`, { waitUntil: "load" });
  await page.waitForSelector("[data-column=tablet] [data-bundle]");
  const phc = page.locator("[data-connectivity] [role=switch]").nth(2);
  if ((await phc.getAttribute("aria-checked")) === "true") await press(phc);
  await press(page.locator("[data-collect]"));
  await page.waitForFunction(() => document.querySelectorAll("[data-column=asha] [data-bundle]").length >= 3, null, { timeout: 15_000 });
  await shot("sync-collected-no-signal");
  await press(phc);
  await press(page.locator("[data-deliver]"));
  await page.waitForFunction(() => document.querySelectorAll("[data-column=asha] [data-bundle]").length === 0, null, { timeout: 15_000 });
  await shot("sync-delivered");
  check("ASHA: three alerts, detail, collect with no signal, deliver", alerts === 3);

  // 5. Clinic: Dhiren's falling curve, domains, voice, the FHIR bundle.
  await page.goto(`${base}/c`, { waitUntil: "load" });
  await page.waitForSelector("[data-clinic-row]");
  await shot("clinic-list");
  for (const tab of ["overview", "domains", "voice", "record"]) {
    await page.goto(`${base}/c/patient/dhiren?tab=${tab}`, { waitUntil: "load" });
    await page.waitForSelector(`[data-tab=${tab}] *`);
    await sleep(800);
    await shot(`clinic-dhiren-${tab}`);
  }
  check("clinic record with charts and the FHIR bundle opens offline", (await page.locator("[data-fhir-viewer]").count()) === 1);

  // 6. Family consent: voice off, a new ledger entry.
  await page.goto(`${base}/g/consent`, { waitUntil: "load" });
  await page.waitForSelector("[data-ledger-row]");
  await press(page.locator("[role=switch]").nth(1));
  await page.waitForFunction(() => document.querySelectorAll("[data-ledger-row]").length >= 2);
  await shot("consent-voice-off-ledger");
  check("turning voice off adds a ledger entry offline", (await page.locator("[data-ledger-row]").count()) >= 2);
  await press(page.getByRole("button", { name: /Verify/ }));
  await page.waitForSelector("[data-ledger-check]");
  await shot("consent-ledger-verified");
  check("C1: the ledger verifies as intact offline", (await page.locator("[data-ledger-check]").getAttribute("data-ledger-check")) === "intact");

  // 7. Demo console: what is simulated.
  await page.goto(`${base}/dev/console`, { waitUntil: "load" });
  await page.waitForSelector("[data-summary-row]");
  await page.getByText("What is simulated").scrollIntoViewIfNeeded();
  await shot("console-what-is-simulated");

  console.log(`INFO  failed requests while offline: ${failedRequests.length}`);
  for (const f of failedRequests) console.log(`      ${f}`);
  console.log(`INFO  console errors: ${consoleErrors.length}`);
  for (const e of consoleErrors) console.log(`      ${e.slice(0, 200)}`);
  check("every picture showed on every screen", brokenPictures.length === 0, brokenPictures.slice(0, 3).join(", "));
  check("nothing needed the network", failedRequests.length === 0);
} finally {
  await browser.close();
  await new Promise((r) => server.httpServer.close(r));
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:offline ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
