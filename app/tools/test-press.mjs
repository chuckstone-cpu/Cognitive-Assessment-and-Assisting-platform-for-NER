// Playwright test for the shared usePress hook (04_ELDERLY_UI_GUIDELINES rules T4, T5, T6).
//   npm run test:press
// Uses real touch events (through the DevTools protocol) on the press pad at /dev/components,
// and on the patient sample page for the new-screen guard.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5196, strictPort: false } });
await server.listen();
const baseUrl = server.resolvedUrls.local[0].replace(/\/$/, "");

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
const page = await context.newPage();
const cdp = await context.newCDPSession(page);
const sleep = (ms) => page.waitForTimeout(ms);

const touch = (type, points) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) });
/** Finger down at (x, y), optional slide to (x + dx, y + dy), held for holdMs, then up. */
async function press(x, y, { holdMs = 60, dx = 0, dy = 0 } = {}) {
  await touch("touchStart", [[x, y]]);
  if (dx || dy) {
    for (let i = 1; i <= 5; i++) await touch("touchMove", [[x + (dx * i) / 5, y + (dy * i) / 5]]);
  }
  await sleep(holdMs);
  await touch("touchEnd", []);
}

const results = [];
function check(name, actual, expected) {
  const ok = actual === expected;
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: expected ${expected}, got ${actual}`);
}

try {
  await page.goto(`${baseUrl}/dev/components`, { waitUntil: "networkidle" });
  const pad = page.locator("[data-press-pad] button").first();
  await pad.scrollIntoViewIfNeeded();
  const count = async () => Number(await page.locator("[data-press-count]").textContent());
  const centre = async () => {
    const b = await pad.boundingBox();
    return [b.x + b.width / 2, b.y + b.height / 2, b];
  };
  let [x, y, box] = await centre();

  // T8: pressed state while the finger is down
  await touch("touchStart", [[x, y]]);
  await sleep(80);
  check("T8 pressed state shows within 100ms of finger-down", await pad.getAttribute("data-pressed"), "true");
  check("T4 nothing fires while the finger is still down", await count(), 0);
  await sleep(1920);
  await touch("touchEnd", []);
  await sleep(100);
  check("T4 a 2-second hold activates exactly once", await count(), 1);

  await sleep(700);
  await press(x, y, { dx: 25, dy: 0, holdMs: 100 });
  await sleep(100);
  check("T5 a press that slides 25px activates", await count(), 2);

  await sleep(700);
  await press(x, y);
  await sleep(300);
  await press(x, y);
  await sleep(100);
  check("T6 two taps 300ms apart activate once", await count(), 3);

  await sleep(700);
  await press(x, y, { dx: 0, dy: box.height / 2 + 60, holdMs: 100 });
  await sleep(100);
  check("T5 a press that ends 60px outside the target does not activate", await count(), 3);

  await sleep(700);
  await touch("touchStart", [[x, y], [x + 300, y + 200], [x + 350, y + 250]]);
  await sleep(100);
  await touch("touchEnd", []);
  await sleep(100);
  check("T7 three fingers down at once are ignored", await count(), 3);

  await sleep(700);
  await press(x, y);
  await sleep(100);
  check("a normal tap still works afterwards", await count(), 4);

  // T6 new-screen guard: a tap in the first 500ms of a patient screen is ignored.
  await page.goto(`${baseUrl}/dev/components/patient-sample`, { waitUntil: "commit" });
  const done = page.locator("[data-done-count] button");
  await done.waitFor();
  const d = await done.boundingBox();
  await press(d.x + d.width / 2, d.y + d.height / 2);
  await sleep(100);
  check("T6 a tap in the first 500ms of a new patient screen is ignored", await page.locator("[data-done-count]").getAttribute("data-done-count"), "0");
  await sleep(700);
  await press(d.x + d.width / 2, d.y + d.height / 2);
  await sleep(100);
  check("the same tap after 500ms activates", await page.locator("[data-done-count]").getAttribute("data-done-count"), "1");
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:press ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
