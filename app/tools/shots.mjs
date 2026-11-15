// Screenshot script (01_BUILD_SPEC section 1.3).
// Usage: npm run shots -- <task id>          (from app/, or add --prefix app from the repo root)
// Opens the routes listed for the task and saves PNGs to <repo>/reports/<task id>/.
// It starts its own Vite dev server unless SHOTS_BASE_URL is set.
//
// A shot is: { name, path, width?, height?, fullPage?, fonts? }
//   fonts: CSS selectors. For each, the script prints the computed font-family and the
//          fonts the browser really used to draw the text (from the DevTools protocol).

import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const DEFAULT_SIZE = { width: 1280, height: 800 };

const TASKS = {
  A0: [{ name: "home", path: "/", fonts: ['[data-testid="latin-line"]', '[data-testid="as-line"]'] }],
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

    const file = path.join(outDir, `${shot.name}.png`);
    await page.screenshot({ path: file, fullPage: shot.fullPage ?? false });
    console.log(`saved ${path.relative(repoDir, file).replaceAll("\\", "/")}  (${shot.path} at ${size.width}x${size.height})`);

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
