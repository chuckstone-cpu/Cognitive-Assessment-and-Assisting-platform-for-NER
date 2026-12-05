// Checks for tasks A13 (onboarding and consent), A14 (guardian home, settings, album, lessons) and A15 (ASHA).
//   npm run test:roles

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5190, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const info = (label, value) => console.log(`INFO  ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

async function fresh(viewport = { width: 1280, height: 800 }, init) {
  const ctx = await browser.newContext({ viewport });
  if (init) await ctx.addInitScript(init);
  const page = await ctx.newPage();
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  await page.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 30_000 });
  return { ctx, page };
}
const counts = (page) =>
  page.evaluate(async () => {
    const db = window.__xoworoni.db;
    const names = ["patients", "guardians", "consents", "sessions", "familyPhotos", "alerts", "bundles"];
    return Object.fromEntries(await Promise.all(names.map(async (n) => [n, await db.table(n).count()])));
  });
const patientCounts = (page, id) =>
  page.evaluate(async (pid) => {
    const db = window.__xoworoni.db;
    const names = ["sessions", "abilities", "acoustics", "alerts", "bundles", "familyPhotos", "lessonsRead", "consents", "guardians"];
    return Object.fromEntries(await Promise.all(names.map(async (n) => [n, await db.table(n).where("patientId").equals(pid).count()])));
  }, id);
const setDemo = (page, patch) =>
  page.evaluate((p) => {
    const cur = JSON.parse(localStorage.getItem("xoworoni.demo") ?? '{"state":{},"version":0}');
    cur.state = { ...cur.state, ...p };
    localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
  }, patch);
const setSettings = (page, keys) =>
  page.evaluate((k) => {
    const s = { largerText: false, largerPictures: false, highContrast: false, slowerSpeech: false, louderVibrate: false, leftHanded: false, noCameraMic: false };
    for (const x of k) s[x] = true;
    return window.__xoworoni.db.patients.update("joymoti", { settings: s });
  }, keys);
const clickText = async (page, selector) => {
  await page.waitForTimeout(700); // buttons ignore a second press within 600ms (rule T6)
  await page.locator(selector).first().click();
  await page.waitForTimeout(250);
};

try {
  // ---------------- A13 ----------------
  console.log("\n== A13 onboarding and consent ==");
  {
    const { ctx, page } = await fresh();
    const before = await counts(page);
    const patientBefore = await page.evaluate(() => window.__xoworoni.db.patients.get("joymoti"));
    await page.goto(`${base}/g/onboarding`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-onboarding-step='1']");

    // Validation: a short mobile number is refused.
    await page.fill("#mobile", "12345");
    await clickText(page, "[data-onboarding-step] > div:last-child button >> nth=-1");
    check("step 1 refuses a short mobile number", (await page.locator("[data-error=mobile]").count()) === 1 && (await page.locator("[data-onboarding-step='1']").count()) === 1);
    await page.fill("#mobile", "9000000001");
    const next = () => clickText(page, "[data-onboarding-step] > div:last-child button >> nth=-1");
    await next();
    await page.waitForSelector("[data-onboarding-step='2']");
    await page.locator("[data-field=abha] button").first().click();
    await page.waitForTimeout(200);
    const abha = await page.inputValue("#abha");
    check("Create ABHA makes a number in the NN-NNNN-NNNN-NNNN format", /^\d{2}-\d{4}-\d{4}-\d{4}$/.test(abha), abha);
    await next();
    await page.waitForSelector("[data-onboarding-step='3']");
    await next();
    await page.waitForSelector("[data-onboarding-step='4']");
    const switches = await page.evaluate(() =>
      [...document.querySelectorAll("[data-onboarding-step='4'] [role=switch]")].map((s) => ({ on: s.getAttribute("aria-checked"), locked: s.getAttribute("aria-disabled") })),
    );
    info("step 4 switches (games, voice, camera, share, research)", switches);
    check("research consent is off by default", switches[4].on === "false");
    check("game results consent cannot be turned off", switches[0].on === "true" && switches[0].locked === "true");
    // Press the locked switch the way a person would (Playwright will not click an aria-disabled control).
    const games = await page.locator("[data-onboarding-step='4'] [role=switch]").first().boundingBox();
    await page.mouse.click(games.x + 40, games.y + games.height / 2);
    await page.waitForTimeout(200);
    check("pressing the games switch leaves it on", (await page.locator("[data-onboarding-step='4'] [role=switch]").first().getAttribute("aria-checked")) === "true");
    check('"No Aadhaar number is collected" is visible on step 4', await page.locator("[data-no-aadhaar]").isVisible());
    await next();
    await page.waitForSelector("[data-onboarding-step='5']");
    const atStep5 = await counts(page);
    const patientAt5 = await page.evaluate(() => window.__xoworoni.db.patients.get("joymoti"));
    info("table counts before onboarding / at step 5 before confirming", { before, atStep5 });
    check("nothing is written before step 5 is confirmed", JSON.stringify(before) === JSON.stringify(atStep5) && patientAt5.abha === patientBefore.abha);

    // Confirm needs a signature (or typed name) and the code.
    await clickText(page, "[data-onboarding-step] > div:last-child button >> nth=-1");
    check("confirm is refused without a signature and code", (await page.locator("[data-error=signature]").count()) === 1 && (await page.locator("[data-error=otp]").count()) === 1);
    const pad = await page.locator("[data-signature]").boundingBox();
    await page.mouse.move(pad.x + 40, pad.y + 60);
    await page.mouse.down();
    await page.mouse.move(pad.x + 200, pad.y + 120, { steps: 8 });
    await page.mouse.move(pad.x + 320, pad.y + 50, { steps: 8 });
    await page.mouse.up();
    await page.fill("#otp", "123456");
    await clickText(page, "[data-onboarding-step] > div:last-child button >> nth=-1");
    await page.waitForURL(/\/g$/);
    const after = await counts(page);
    const consent = await page.evaluate(() => window.__xoworoni.db.consents.toArray());
    const patientAfter = await page.evaluate(() => window.__xoworoni.db.patients.get("joymoti"));
    info("table counts after confirming", after);
    info("first consent entry", consent[0]);
    check(
      "confirming writes the consent entry and the guardian's details, then opens /g",
      after.consents === 1 && consent[0].action === "grant" && consent[0].scopes.research === false && consent[0].signature === "drawn" && patientAfter.abha === abha,
    );

    // /g/consent: a toggle adds a ledger row.
    await page.goto(`${base}/g/consent`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-ledger-row]");
    await page.locator("[role=switch]").nth(1).click(); // voice
    await page.waitForFunction(() => document.querySelectorAll("[data-ledger-row]").length === 2);
    const rows = await page.evaluate(() => [...document.querySelectorAll("[data-ledger-row]")].map((r) => r.innerText.replace(/\s+/g, " ")));
    info("ledger rows", rows);
    check("changing a toggle adds a ledger row", rows.length === 2 && (await page.evaluate(async () => (await window.__xoworoni.db.consents.toArray()).at(-1).scopes.voice)) === false);

    // Withdraw and delete.
    const beforeWithdraw = await patientCounts(page, "joymoti");
    await page.locator("button", { hasText: /Withdraw all consent|TODO/ }).first().click().catch(async () => page.locator("[data-role-shell] main button").last().click());
    await page.waitForSelector("[role=dialog]");
    await page.locator("[role=dialog] button").last().click();
    await page.waitForFunction(async () => (await window.__xoworoni.db.sessions.where("patientId").equals("joymoti").count()) === 0);
    await page.waitForTimeout(300);
    const afterWithdraw = await patientCounts(page, "joymoti");
    info("Joymoti's data before / after withdraw", { beforeWithdraw, afterWithdraw });
    const others = await page.evaluate(() => window.__xoworoni.db.sessions.where("patientId").equals("dhiren").count());
    check(
      "withdraw-and-delete empties that patient's data, keeps one withdraw entry, and leaves others alone",
      Object.entries(afterWithdraw).every(([k, v]) => (k === "consents" ? v === 1 : v === 0)) && others > 0,
    );
    await ctx.close();
  }

  // ---------------- A14 ----------------
  console.log("\n== A14 guardian home, settings, album, lessons ==");
  {
    // S1 to S7, each against the patient area. Speech and vibration are captured by small stubs.
    const init = () => {
      window.__spoken = [];
      window.__vibrations = 0;
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: { getVoices: () => [{ lang: "as-IN", name: "test" }], speak: (u) => window.__spoken.push({ rate: u.rate, volume: u.volume }), cancel() {}, addEventListener() {}, removeEventListener() {} },
      });
      window.SpeechSynthesisUtterance = class {
        constructor(t) {
          this.text = t;
        }
      };
      navigator.vibrate = () => (window.__vibrations++, true);
    };
    const { ctx, page } = await fresh({ width: 1280, height: 800 }, init);
    const shell = (sel) => page.evaluate((s) => [...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility())?.querySelector(s) ?? null, sel);
    const open = async (url, keys) => {
      await setSettings(page, keys);
      await page.goto(base + url, { waitUntil: "networkidle" });
      await page.waitForFunction(() => [...document.querySelectorAll("[data-patient-shell]")].some((e) => e.checkVisibility()));
      await page.waitForTimeout(1600);
    };
    const shellAttr = (name) => page.evaluate((n) => [...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility()).getAttribute(n), name);

    await open("/p?state=home", []);
    const plainFont = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("[data-greeting]")).fontSize));
    await open("/p?state=home", ["largerText"]);
    const bigFont = await page.evaluate(() => parseFloat(getComputedStyle(document.querySelector("[data-greeting]")).fontSize));
    check("S1 larger text: patient text a fifth bigger", Math.abs(bigFont / plainFont - 1.2) < 0.01, `${plainFont}px to ${bigFont}px`);

    await open("/p/session?state=learn-all", []);
    const four = await page.locator("[data-screen=learn-tap] [data-choice]").count();
    await open("/p/session?state=learn-all", ["largerPictures"]);
    const two = await page.locator("[data-screen=learn-tap] [data-choice]").count();
    await open("/p/session?state=recall", ["largerPictures"]);
    const recallPage = await page.locator("[data-screen=recall] [data-choice]").count();
    check("S2 larger pictures: two choices to a screen, recall in screens of four", four === 4 && two === 2 && recallPage === 4, `${four} to ${two}; recall ${recallPage}`);

    await open("/p?state=home", ["highContrast"]);
    const hc = await page.evaluate(() => {
      const s = [...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility());
      return { bg: getComputedStyle(s).backgroundColor, weight: getComputedStyle(s.querySelector("[data-greeting]")).fontWeight, attr: s.dataset.highContrast };
    });
    check("S3 high contrast: pure white surface and bold text", hc.bg === "rgb(255, 255, 255)" && hc.weight === "700", JSON.stringify(hc));

    await page.evaluate(() => (window.__spoken = []));
    await open("/p?state=home", ["slowerSpeech"]);
    const slow = await page.evaluate(() => window.__spoken.at(-1));
    await open("/p?state=home", []);
    const normal = await page.evaluate(() => window.__spoken.at(-1));
    check("S4 slower speech: rate 0.7 instead of 0.85", slow?.rate === 0.7 && normal?.rate === 0.85, JSON.stringify({ slow, normal }));

    await page.evaluate(() => (window.__vibrations = 0));
    await open("/p?state=home", ["louderVibrate"]);
    const beforeTouch = await page.evaluate(() => window.__vibrations);
    await page.mouse.click(80, 84); // the Speak button: the first touch, after which the browser allows vibration
    await page.waitForTimeout(1500);
    const loud = await page.evaluate(() => ({ last: window.__spoken.at(-1), vibrations: window.__vibrations }));
    info("S5 vibrations before / after the first touch", { beforeTouch, after: loud.vibrations });
    check("S5 louder and vibrate: full volume and a buzz at the prompt", loud.last?.volume === 1 && normal?.volume === 0.8 && loud.vibrations >= 1, JSON.stringify(loud));

    await open("/p?state=home", ["leftHanded"]);
    const mainX = await page.evaluate(() => {
      const s = [...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility());
      return s.querySelector("footer > div:last-child button").getBoundingClientRect().x;
    });
    check("S6 left-handed: the main button moves to the bottom left", mainX < 400 && (await shellAttr("data-left-handed")) === "true", `x=${Math.round(mainX)}`);

    await open("/p/album?album=album.home&i=0", []);
    const withTalk = await page.locator("[data-screen=album-view] button").count();
    await open("/p/album?album=album.home&i=0", ["noCameraMic"]);
    const noTalk = await page.locator("[data-screen=album-view] button").count();
    check("S7 no camera or microphone: the album's talk button goes", noTalk === withTalk - 1, `${withTalk} to ${noTalk} buttons`);
    await setSettings(page, []);

    // The plain state per seeded patient.
    const states = {};
    for (const id of ["joymoti", "dhiren", "rupali", "abdul", "bina"]) {
      await setDemo(page, { currentPatientId: id });
      await page.goto(`${base}/g`, { waitUntil: "networkidle" });
      await page.waitForSelector("[data-plain-state]");
      states[id] = { state: await page.locator("[data-plain-state]").getAttribute("data-plain-state"), notPlaying: (await page.locator("[data-not-playing]").count()) > 0 };
    }
    info("plain state per patient", states);
    check(
      "steady, watch and referred each appear for the right seeded patient",
      states.joymoti.state === "steady" && states.bina.state === "watch" && states.dhiren.state === "referred" && states.rupali.state === "referred" && states.abdul.state === "steady" && states.abdul.notPlaying,
    );
    const week = await page.evaluate(() => document.querySelector("[data-allow-number]").innerText);
    info("week sentence (Bina)", week);

    // Family photo through the real file picker.
    await setDemo(page, { currentPatientId: "joymoti" });
    await page.goto(`${base}/g/album`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-family-photos]", { state: "attached" });
    await page.setInputFiles("[data-photo-input]", path.join(appDir, "public/packs/assam/img/japi.jpg"));
    await page.waitForSelector("[data-photo-draft]");
    await page.fill("#who", "Test person");
    await page.locator("[data-photo-draft] button").first().click();
    await page.waitForSelector("[data-family-photos='1']");
    await page.goto(`${base}/p/album`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-screen=album-list]");
    // The album list can draw before the photo query answers on a busy machine: give it a moment.
    const familyShown = await page
      .waitForFunction(() => document.querySelector("[data-screen=album-list]")?.dataset.albums?.endsWith("album.family"), null, { timeout: 5000 })
      .then(() => true, () => false);
    check("a photo added in the family album appears in the patient's My family album", familyShown);

    // Lessons.
    await page.goto(`${base}/g/learn`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-lesson]");
    const lessons = await page.locator("[data-lesson]").count();
    await page.goto(`${base}/g/learn/L2`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-step-card]");
    const pending = await page.locator("[data-translation-pending]").count();
    const steps = await page.locator("[data-step-card]").count();
    await page.locator("[data-role-shell] main button").last().click(); // mark as done
    await page.waitForTimeout(400);
    await page.goto(`${base}/g/learn`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-lesson]");
    const ticked = await page.locator("[data-lesson='L2'] [data-read]").count();
    check("all eight lessons render; step text shows English with a 'translation pending' note", lessons === 8 && steps === 4 && pending >= 4, `${lessons} lessons, ${steps} steps, ${pending} notes`);
    check("a lesson marked as done shows a tick in the list", ticked === 1);
    await ctx.close();
  }

  // ---------------- A15 ----------------
  console.log("\n== A15 ASHA alerts and sync ==");
  {
    const { ctx, page } = await fresh({ width: 390, height: 844 });
    await page.goto(`${base}/a`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-alert]");
    const alerts = await page.evaluate(() => [...document.querySelectorAll("[data-alert]")].map((e) => `${e.dataset.alert}:${e.dataset.rule}`));
    info("ASHA alerts, in order", alerts);
    check("exactly three alerts: Rupali (voice, urgent first), Dhiren (decline), Bina (below cut-off)", JSON.stringify(alerts) === JSON.stringify(["rupali:voice", "dhiren:decline", "bina:belowCutoff"]));
    check("Abdul's 'not playing' is not shown to the ASHA", !alerts.some((a) => a.startsWith("abdul")));
    const links = await page.evaluate(() => [...document.querySelectorAll("a")].map((a) => a.getAttribute("href")).filter((h) => h && h.startsWith("/a/patient")));
    await page.goto(`${base}/a/patient/abdul`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-role-shell] main *");
    await page.waitForTimeout(500);
    check("there is no way to browse non-alert patients", links.length === 0 && (await page.locator("[data-not-alert]").count()) === 1 && (await page.locator("[data-alert-detail]").count()) === 0);

    await page.goto(`${base}/a/patient/dhiren`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-alert-detail]");
    check("alert detail shows the reason, a 30-day trend and the steps", (await page.locator("[data-sparkline]").count()) === 1 && (await page.locator("ol li").count()) === 3);

    // Mark visited.
    await page.goto(`${base}/a`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-alert='bina']");
    await page.locator("[data-alert='bina'] button").nth(1).click();
    await page.waitForSelector("[data-outcomes]");
    await page.locator("[data-outcome=referred]").click();
    await page.waitForFunction(() => !document.querySelector("[data-alert='bina']"));
    const bina = await page.evaluate(async () => (await window.__xoworoni.db.alerts.where("patientId").equals("bina").toArray())[0]);
    check("marking an alert visited removes it and records the outcome", bina.status === "visited" && bina.outcome === "referred");

    // Sync with every signal off.
    await setDemo(page, { network: { village: false, asha4g: false, phc: false } });
    await page.goto(`${base}/a/sync`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-column=tablet] [data-bundle]");
    const deliverOff = await page.locator("[data-deliver]").getAttribute("data-enabled");
    const explained = await page.locator("[data-need-signal]").isVisible();
    await page.locator("[data-collect]").click();
    await page.waitForFunction(() => document.querySelectorAll("[data-column=asha] [data-bundle]").length === 3, null, { timeout: 10_000 });
    check("collect works with every signal off", true);
    check("deliver is disabled until the health centre or 4G is on, with a one-line explanation", deliverOff === "false" && explained);
    await page.locator("[data-connectivity] [role=switch]").nth(2).click(); // health centre broadband on
    await page.waitForTimeout(300);
    await page.locator("[data-deliver]").click();
    await page.waitForFunction(() => document.querySelectorAll("[data-column=clinic] [data-bundle]").length === 3, null, { timeout: 10_000 });
    await page.locator("[data-collect]").click();
    await page.waitForFunction(() => document.querySelectorAll("[data-receipt]").length === 3, null, { timeout: 10_000 });
    const hops = await page.evaluate(async () => (await window.__xoworoni.db.bundles.toArray())[0].hops.map((h) => h.holder));
    info("hops of one bundle", hops);
    check("deliver moves the bundles to the health centre, and the next collect brings back receipts", JSON.stringify(hops) === JSON.stringify(["tablet", "asha", "clinic"]));
    await page.locator("button", { hasText: /Open a bundle/ }).click();
    await page.waitForSelector("[data-envelope]");
    check("the bundle envelope opens", (await page.locator("[data-envelope] dt").count()) === 7);
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:roles ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
