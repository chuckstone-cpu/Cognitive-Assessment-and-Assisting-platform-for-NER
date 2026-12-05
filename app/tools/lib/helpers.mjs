// Shared helpers for the Phase C browser checks (patient-area navigation and a full session).
// Call useBase(url) once before using playSession.

let base = "";
export function useBase(url) {
  base = url;
}

export const sleep = (page, ms) => page.waitForTimeout(ms);

/** The visible patient screen: its data-screen and data-step. */
export async function screen(page) {
  return page.evaluate(() => {
    const el = [...document.querySelectorAll("[data-screen]")].find((e) => e.checkVisibility());
    const stepEl = el?.closest("[data-step]") ?? el;
    return el ? { screen: el.dataset.screen, step: el.dataset.step ?? stepEl?.dataset.step ?? null } : { screen: null, step: null };
  });
}

export async function centreOf(page, js) {
  const box = await page.evaluate(js);
  if (!box) throw new Error("element not found");
  return [box.x + box.w / 2, box.y + box.h / 2];
}
export const rectOf = (selectorFn) =>
  `(() => { const e = (${selectorFn})(); if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`;
export const visibleShell = `() => [...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility())`;

export async function clickMain(page) {
  const [x, y] = await centreOf(page, rectOf(`() => (${visibleShell})()?.querySelector("footer > div:last-child button")`));
  await page.mouse.click(x, y);
}
export async function clickIn(page, selector, index = 0) {
  const [x, y] = await centreOf(page, rectOf(`() => [...(${visibleShell})().querySelectorAll(${JSON.stringify(selector)})][${index}]`));
  await page.mouse.click(x, y);
}
export async function hasMain(page) {
  return page.evaluate((fn) => !!eval(fn)()?.querySelector("footer > div:last-child button"), visibleShell);
}
export async function waitScreen(page, name, timeout = 20_000) {
  await page.waitForFunction((n) => [...document.querySelectorAll("[data-screen]")].some((e) => e.dataset.screen === n && e.checkVisibility()), name, {
    timeout,
  });
}

export async function setDemo(page, patch) {
  await page.evaluate((p) => {
    const raw = localStorage.getItem("xoworoni.demo");
    const cur = raw ? JSON.parse(raw) : { state: {}, version: 0 };
    cur.state = { ...cur.state, ...p };
    localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
  }, patch);
}

/** A fresh seed from the demo console, and the patient's teaching screens marked as done. */
export async function freshSeed(page, patient) {
  await page.goto(`${base}/dev/console`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => document.querySelector('[data-count="patients"]')?.textContent === "5", null, { timeout: 60_000 });
  await page.getByText("Seed demo data").click();
  await page.waitForFunction(() => !document.body.innerText.includes("Working:") && document.querySelector("[data-fingerprint]")?.textContent?.length === 64, null, { timeout: 60_000 });
  await page.evaluate((id) => window.__xoworoni.db.patients.update(id, { taught: true }), patient);
}

/** A real consent change through the app's own sealed ledger (task C1). */
export async function setScopes(page, patient, scopes) {
  await page.evaluate(
    async ({ id, scopes }) => {
      const { changeConsent } = await import("/src/data/index.ts");
      const g = await window.__xoworoni.db.guardians.where("patientId").equals(id).first();
      await changeConsent(id, g?.id ?? `guardian-${id}`, { games: true, voice: false, camera: false, share: false, research: false, ...scopes });
    },
    { id: patient, scopes },
  );
}

export async function playSession(page, mode = "helper", onLanguage = null, onBody = null) {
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

