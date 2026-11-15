// Screenshot script (01_BUILD_SPEC section 1.3).
// Usage: npm run shots -- <task id>          (from app/, or add --prefix app from the repo root)
// Opens the routes listed for the task and saves PNGs to <repo>/reports/<task id>/.
// It starts its own Vite dev server unless SHOTS_BASE_URL is set.
//
// A shot is: { name, path, width?, height?, fullPage?, fonts?, sliceHeight?, report? }
//   sliceHeight: save the full page as numbered pieces of this height (name-01.png, ...)
//   report: a function run in the page; whatever it returns is printed
//   fonts: CSS selectors. For each, the script prints the computed font-family and the
//          fonts the browser really used to draw the text (from the DevTools protocol).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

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
};

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repoDir = path.resolve(appDir, "..");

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
    const context = await browser.newContext({ viewport: size, deviceScaleFactor: 1 });
    const page = await context.newPage();
    const errors = [];
    page.on("console", (msg) => msg.type() === "error" && errors.push(msg.text()));
    page.on("pageerror", (err) => errors.push(String(err)));

    await page.goto(server.baseUrl + shot.path, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    // Lazy pictures below the fold would otherwise be blank in a full-page shot.
    await page.evaluate(() => document.querySelectorAll('img[loading="lazy"]').forEach((i) => (i.loading = "eager")));
    // Every picture decoded and every file check finished before the shutter.
    await page.waitForFunction(
      () => [...document.images].every((i) => i.complete) && !document.querySelector('[data-file-state="loading"]'),
      null,
      { timeout: 120_000 },
    );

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
      await page.screenshot({ path: file, fullPage: shot.fullPage ?? false });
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
