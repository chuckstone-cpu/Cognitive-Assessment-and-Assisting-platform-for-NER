// Audit for the family and ASHA areas (docs/04_ELDERLY_UI_GUIDELINES.md section 12).
//   npm run audit:roles
// Family (/g): text 18px or more, targets 56px high or more, text contrast 7:1, and on the guardian home no
// number other than "N of 7 days". ASHA (/a): text 16px or more, targets 56px high or more, contrast 7:1, at
// 390x844 (phone) and 1280x800; on the phone the main action sits in the bottom half of the screen.
// As decided for the patient area (2026-11-29), white text on the brand fills needs 4.5:1.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const FAMILY = { minText: 18, minTarget: 56 };
const ASHA = { minText: 16, minTarget: 56 };
const CLINIC = { minText: 14, minTarget: 40, minContrast: 4.5 };

const JOBS = [
  ...[1, 2, 3, 4, 5].map((n) => ({ area: "family", path: `/g/onboarding?step=${n}`, size: [1280, 800] })),
  { area: "family", path: "/g", size: [1280, 800], numbers: true },
  { area: "family", path: "/g", size: [1280, 800], numbers: true, setup: "dhiren" },
  { area: "family", path: "/g/album", size: [1280, 800] },
  { area: "family", path: "/g/learn", size: [1280, 800] },
  { area: "family", path: "/g/learn/L1", size: [1280, 800] },
  { area: "family", path: "/g/consent", size: [1280, 800] },
  { area: "family", path: "/g/consent", size: [1280, 800], setup: "consent" },
  ...[[390, 844], [1280, 800]].flatMap((size) => [
    { area: "asha", path: "/a", size, primary: true },
    { area: "asha", path: "/a/patient/dhiren", size, primary: true },
    { area: "asha", path: "/a/sync", size, primary: true },
  ]),
  { area: "clinic", path: "/c", size: [1280, 800] },
  ...["overview", "domains", "voice", "record"].map((tab) => ({ area: "clinic", path: `/c/patient/dhiren?tab=${tab}`, size: [1280, 800] })),
];

function audit(rules) {
  const out = [];
  const fail = (rule, el, value) => out.push({ rule, element: describe(el), value });
  function describe(el) {
    const text = (el.innerText || el.getAttribute?.("aria-label") || el.getAttribute?.("id") || "").trim().replace(/\s+/g, " ").slice(0, 50);
    return `${el.tagName.toLowerCase()}${text ? ` "${text}"` : ""}`;
  }
  const visible = (el) => el.checkVisibility() && el.getBoundingClientRect().width > 0;

  const texts = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    if (!n.nodeValue.trim()) continue;
    const el = n.parentElement;
    if (!el || ["SCRIPT", "STYLE", "OPTION"].includes(el.tagName) || !visible(el)) continue;
    texts.push({ el, text: n.nodeValue.trim() });
  }

  const seen = new Set();
  for (const { el } of texts) {
    if (seen.has(el)) continue;
    seen.add(el);
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (fs < rules.minText - 0.01) fail("text size", el, `${fs}px, needs ${rules.minText}px`);
  }

  for (const el of document.querySelectorAll("button, a, [role=button], input, select, textarea, [data-touch]")) {
    if (!visible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.height < rules.minTarget - 0.5) fail("target size", el, `${Math.round(r.width)}x${Math.round(r.height)}, needs ${rules.minTarget}px high`);
  }

  // Contrast
  const parse = (s) => {
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (t, u) => ({ r: t.r * t.a + u.r * (1 - t.a), g: t.g * t.a + u.g * (1 - t.a), b: t.b * t.a + u.b * (1 - t.a), a: 1 });
  const bgOf = (el) => {
    const layers = [];
    for (let n = el; n && n !== document; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 1) break;
      }
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (const l of layers.reverse()) bg = over(l, bg);
    return bg;
  };
  const lum = ({ r, g, b }) => {
    const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const root = getComputedStyle(document.documentElement);
  const hex = (v) => {
    const h = root.getPropertyValue(v).trim().replace("#", "");
    return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 };
  };
  const brand = ["--c-primary", "--c-positive", "--c-info"].map(hex);
  const same = (a, b) => Math.abs(a.r - b.r) < 2 && Math.abs(a.g - b.g) < 2 && Math.abs(a.b - b.b) < 2;
  const seenC = new Set();
  for (const { el } of texts) {
    if (seenC.has(el)) continue;
    seenC.add(el);
    const bg = bgOf(el);
    const fgRaw = parse(getComputedStyle(el).color);
    if (!fgRaw) continue;
    const fg = over(fgRaw, bg);
    const [hi, lo] = [lum(fg), lum(bg)].sort((a, b) => b - a);
    const ratio = (hi + 0.05) / (lo + 0.05);
    const white = fg.r > 254 && fg.g > 254 && fg.b > 254;
    const need = rules.minContrast ?? (white && brand.some((c) => same(c, bg)) ? 4.5 : 7);
    if (ratio < need) fail("contrast", el, `${ratio.toFixed(2)}:1, needs ${need}:1`);
  }

  if (rules.numbers) {
    for (const { el, text } of texts) {
      if (/[0-9০-৯]/.test(text) && !el.closest("[data-allow-number]")) fail("numbers", el, `"${text.slice(0, 40)}" (only "N of 7 days" is allowed)`);
    }
  }

  if (rules.primary && window.innerWidth < 768) {
    for (const el of document.querySelectorAll("[data-primary-action]")) {
      const r = el.getBoundingClientRect();
      if (r.top + r.height / 2 < window.innerHeight / 2) fail("one-hand", el, `centre at ${Math.round(r.top + r.height / 2)}px, needs the bottom half`);
    }
  }
  return out;
}

const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5192, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();
const lines = [];

try {
  for (const job of JOBS) {
    const ctx = await browser.newContext({ viewport: { width: job.size[0], height: job.size[1] } });
    const page = await ctx.newPage();
    await page.goto(`${base}/`, { waitUntil: "networkidle" });
    await page.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 30_000 });
    if (job.setup === "consent") {
      await page.evaluate(() =>
        window.__xoworoni.db.consents.add({
          id: "audit-grant",
          patientId: "joymoti",
          guardianId: "pallabi",
          at: "2026-12-01T10:00:00",
          action: "grant",
          scopes: { games: true, voice: true, camera: true, share: true, research: false },
          prevHash: null,
          hash: null,
        }),
      );
    }
    if (job.setup === "dhiren") {
      await page.evaluate(() => {
        const cur = JSON.parse(localStorage.getItem("xoworoni.demo") ?? '{"state":{},"version":0}');
        cur.state.currentPatientId = "dhiren";
        localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
      });
    }
    await page.goto(base + job.path, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-role-shell] main *", { timeout: 15_000 });
    await page.waitForTimeout(500);
    const rules = { ...(job.area === "family" ? FAMILY : job.area === "clinic" ? CLINIC : ASHA), numbers: !!job.numbers, primary: !!job.primary };
    for (const f of await page.evaluate(audit, rules)) {
      lines.push(`${job.path}${job.setup ? ` [${job.setup}]` : ""}  ${job.size.join("x")}  ${f.rule}  ${f.element}  ${f.value}`);
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}

for (const l of lines) console.log(l);
console.log(`\naudit:roles ${lines.length ? "FAIL" : "PASS"}: ${JOBS.length} page states checked, ${lines.length} failure(s).`);
process.exit(lines.length ? 1 : 0);
