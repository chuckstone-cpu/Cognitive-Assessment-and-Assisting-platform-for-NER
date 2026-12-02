// Automated elderly-UI audit (docs/04_ELDERLY_UI_GUIDELINES.md section 14).
//
//   npm run audit:elderly                 audit every patient-area route and state, at 1280x800 and 1024x600
//   npm run audit:elderly -- --selftest   prove the audit works: open the sample with a 60px button and
//                                         expect a T1 failure (exit 0 only if T1 is reported)
//
// One line per failure: route, state, viewport, rule id, element, measured value.
// Exit code 1 when anything fails. Do not add exceptions here; report the rule id instead.

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

// --viewport=800x1280 audits a single other size (A17 checks portrait).
const VIEWPORT_ARG = process.argv.find((x) => x.startsWith("--viewport="))?.slice(11);
const VIEWPORTS = VIEWPORT_ARG
  ? [{ width: Number(VIEWPORT_ARG.split("x")[0]), height: Number(VIEWPORT_ARG.split("x")[1]) }]
  : [
      { width: 1280, height: 800 },
      { width: 1024, height: 600 },
    ];

// Every patient-area route, with the game states reachable through ?state=.
// Later tasks add their game states here. A state may carry extra query parameters ("recall&set=S3").
const SETS = ["S2", "S3", "S4", "S5", "S6"];
const ROUTES = [
  { path: "/dev/components/patient-sample", states: [null] },
  { path: "/p", states: [null, "teach1", "teach2", "teach3", "home", "done-today", "family"] },
  {
    path: "/p/session",
    states: [
      null,
      "intro-memoryLearn",
      "learn-show",
      "learn-all",
      "outro-memoryLearn",
      "intro-body",
      "play-body",
      "outro-body",
      "intro-praxis",
      "intro-drawing",
      "intro-judgment",
      "intro-memoryRecall",
      "recall",
      "recall-3",
      "outro-memoryRecall",
      "intro-language",
      "outro-language",
      "leave",
      "rest",
      ...SETS.flatMap((set) => [`learn-all&set=${set}`, `recall-3&set=${set}`]),
      ...["J1", "J2", "J3", "J4", "J5", "J6", "J7", "J8"].map((j) => `judgment&scenario=${j}`),
      "judgment-prompt",
      "drum-demo",
      "drum-play",
      "drawing",
      "drawing-half",
      "drawing-cube",
      "drawing-pending",
      "body-helper",
      "body-figure",
      "language-cue",
      "language-listening",
      ...["square", "squareDiagonal", "house", "diamondInSquare", "cubePlusSquare"].map((p) => `drawing&pattern=${p}`),
    ],
  },
  { path: "/p/done", states: [null] },
  {
    path: "/p/album",
    // The album uses ?album= and ?i= rather than ?state=; "-" is the album list.
    states: [null, "x&album=album.home&i=0", "x&album=album.home&i=1", "x&album=album.bihu&i=0", "x&album=album.food&i=0", "x&album=album.places&i=4"],
  },
];

const SELFTEST = process.argv.includes("--selftest");
// --settings=largerText,largerPictures,highContrast turns on guardian settings (S1 to S7) for the current patient.
const SETTINGS = (process.argv.find((a) => a.startsWith("--settings="))?.slice(11) ?? "").split(",").filter(Boolean);
const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function startServer() {
  if (process.env.AUDIT_BASE_URL) return { baseUrl: process.env.AUDIT_BASE_URL.replace(/\/$/, ""), close: async () => {} };
  const { createServer } = await import("vite");
  const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5197, strictPort: false } });
  await server.listen();
  return { baseUrl: server.resolvedUrls.local[0].replace(/\/$/, ""), close: () => server.close() };
}

// Runs inside the page. Returns [{ rule, check, element, value }].
function auditPage() {
  const failures = [];
  const fail = (rule, check, el, value) => failures.push({ rule, check, element: describe(el), value });

  function describe(el) {
    if (!el || el === document.documentElement) return "document";
    const text = (el.innerText || el.getAttribute?.("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 40);
    const id = el.id ? `#${el.id}` : "";
    const data = [...(el.attributes ?? [])]
      .filter((a) => a.name.startsWith("data-") && a.name !== "data-pressed" && a.name !== "data-touch")
      .map((a) => `[${a.name}${a.value ? `="${a.value}"` : ""}]`)
      .join("");
    return `${el.tagName.toLowerCase()}${id}${data}${text ? ` "${text}"` : ""}`;
  }

  const isVisible = (el) => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return false;
    for (let n = el; n && n !== document; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) return false;
    }
    return true;
  };
  const inHelper = (el) => !!el.closest("[data-helper-strip]");
  const px = (n) => `${Math.round(n * 10) / 10}px`;

  // Visible text nodes, with the element that holds them.
  const textNodes = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.nodeValue.trim()) continue;
    const el = node.parentElement;
    if (!el || ["SCRIPT", "STYLE", "NOSCRIPT"].includes(el.tagName) || !isVisible(el)) continue;
    textNodes.push({ node, el, text: node.nodeValue.trim() });
  }

  // L2 page scrolls
  const doc = document.documentElement;
  if (doc.scrollHeight > window.innerHeight || doc.scrollWidth > window.innerWidth) {
    fail("L2", "Page scrolls", doc, `content ${doc.scrollWidth}x${doc.scrollHeight} in ${window.innerWidth}x${window.innerHeight}`);
  }
  for (const el of document.body.querySelectorAll("*")) {
    const cs = getComputedStyle(el);
    const scrollsY = /(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1;
    const scrollsX = /(auto|scroll)/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 1;
    if ((scrollsY || scrollsX) && isVisible(el)) {
      fail("L2", "Page scrolls", el, `content ${el.scrollWidth}x${el.scrollHeight} in ${el.clientWidth}x${el.clientHeight}`);
    }
  }

  // Touch targets
  const targets = [...document.querySelectorAll("button, [role=button], a, [data-touch]")].filter(isVisible);
  const rects = targets.map((el) => el.getBoundingClientRect());

  targets.forEach((el, i) => {
    const r = rects[i];
    // T1 small target
    const min = inHelper(el) ? 64 : 96;
    if (r.width < min - 0.5 || r.height < min - 0.5) fail("T1", "Small target", el, `${px(r.width)} x ${px(r.height)}, needs ${min}x${min}`);
    // L5 edge target
    const edge = Math.min(r.left, r.top, window.innerWidth - r.right, window.innerHeight - r.bottom);
    if (edge < 32 - 0.5) fail("L5", "Edge target", el, `${px(edge)} from the screen edge, needs 32px`);
  });

  // T2 crowded targets
  for (let i = 0; i < targets.length; i++) {
    for (let j = i + 1; j < targets.length; j++) {
      if (targets[i].contains(targets[j]) || targets[j].contains(targets[i])) continue;
      const a = rects[i];
      const b = rects[j];
      const dx = Math.max(0, a.left - b.right, b.left - a.right);
      const dy = Math.max(0, a.top - b.bottom, b.top - a.bottom);
      const gap = Math.hypot(dx, dy);
      if (gap < 24 - 0.5) fail("T2", "Crowded targets", targets[i], `${px(gap)} from ${describe(targets[j])}, needs 24px`);
    }
  }

  // X1 small text
  const seenSmall = new Set();
  for (const { el } of textNodes) {
    if (seenSmall.has(el)) continue;
    const size = parseFloat(getComputedStyle(el).fontSize);
    const min = inHelper(el) ? 18 : 24;
    if (size < min - 0.01) {
      seenSmall.add(el);
      fail("X1", "Small text", el, `${px(size)}, needs ${min}px`);
    }
  }

  // C1 low contrast
  const rootStyle = getComputedStyle(document.documentElement);
  const hexToRgb = (hex) => {
    const h = hex.trim().replace("#", "");
    return h.length === 6 ? { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a: 1 } : null;
  };
  const brandFills = ["--c-primary", "--c-positive", "--c-info"].map((v) => hexToRgb(rootStyle.getPropertyValue(v))).filter(Boolean);
  const sameColour = (a, b) => Math.abs(a.r - b.r) < 2 && Math.abs(a.g - b.g) < 2 && Math.abs(a.b - b.b) < 2;
  const parseColor = (s) => {
    const m = s.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const over = (top, under) => ({
    r: top.r * top.a + under.r * (1 - top.a),
    g: top.g * top.a + under.g * (1 - top.a),
    b: top.b * top.a + under.b * (1 - top.a),
    a: 1,
  });
  const effectiveBackground = (el) => {
    const layers = [];
    for (let n = el; n && n !== document; n = n.parentElement) {
      const c = parseColor(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0) {
        layers.push(c);
        if (c.a >= 1) break;
      }
    }
    let bg = { r: 255, g: 255, b: 255, a: 1 };
    for (const layer of layers.reverse()) bg = over(layer, bg);
    return bg;
  };
  const luminance = ({ r, g, b }) => {
    const f = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const seenContrast = new Set();
  for (const { el } of textNodes) {
    if (seenContrast.has(el)) continue;
    seenContrast.add(el);
    const bg = effectiveBackground(el);
    const fgRaw = parseColor(getComputedStyle(el).color);
    if (!fgRaw) continue;
    const fg = over(fgRaw, bg);
    const [hi, lo] = [luminance(fg), luminance(bg)].sort((x, y) => y - x);
    const ratio = (hi + 0.05) / (lo + 0.05);
    // Decision by the project owner, 2026-11-29 (A2 gate): white text on the three brand fills that rule C1
    // names (--c-primary, --c-positive, --c-info) needs 4.5:1. All other patient-area text needs 7:1.
    const whiteOnBrand = fg.r > 254 && fg.g > 254 && fg.b > 254 && brandFills.some((c) => sameColour(c, bg));
    const needed = whiteOnBrand ? 4.5 : 7;
    if (ratio < needed) fail("C1", "Low contrast", el, `${ratio.toFixed(2)}:1, needs ${needed}:1`);
  }

  // L4 too many choices
  const choices = [...document.querySelectorAll("[data-choice]")].filter((el) => isVisible(el) && !el.closest("[data-recall-grid]"));
  if (choices.length > 4) fail("L4", "Too many choices", choices[4], `${choices.length} choices, at most 4`);

  // N4 form control
  for (const el of document.querySelectorAll("input, textarea, select, [contenteditable]")) {
    if (el.getAttribute("contenteditable") === "false") continue;
    fail("N4", "Form control", el, el.tagName.toLowerCase());
  }

  // X6 digits shown, X9 banned word
  const banned = /\b(test|scor|wrong|fail|error|level|time)/i;
  for (const { el, text } of textNodes) {
    if (!inHelper(el) && /[0-9০-৯]/.test(text)) fail("X6", "Digits shown", el, `"${text.slice(0, 40)}"`);
    const hit = text.match(banned);
    if (hit) fail("X9", "Banned word", el, `"${hit[0]}" in "${text.slice(0, 40)}"`);
  }

  // X8 clipped text
  const seenClip = new Set();
  for (const { el } of textNodes) {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (seenClip.has(n)) break;
      seenClip.add(n);
      const cs = getComputedStyle(n);
      if (cs.textOverflow === "ellipsis") fail("X8", "Clipped text", n, "text-overflow: ellipsis");
      else if (cs.display !== "inline" && n.clientWidth > 0 && n.scrollWidth > n.clientWidth + 1 && cs.overflowX !== "visible") {
        fail("X8", "Clipped text", n, `text ${n.scrollWidth}px wide in ${n.clientWidth}px`);
      }
    }
  }

  // P missing picture
  for (const el of document.querySelectorAll("[data-missing]")) fail("P", "Missing picture", el, "MISSING box from PackImage");
  for (const { el, text } of textNodes) {
    if (text.includes("MISSING:") && !el.closest("[data-missing]")) fail("P", "Missing picture", el, `"${text.slice(0, 40)}"`);
  }

  return failures;
}

const server = await startServer();
const browser = await chromium.launch();
const lines = [];
let pagesChecked = 0;

try {
  const jobs = SELFTEST
    ? [{ path: "/dev/components/patient-sample", state: null, extra: "break=t1" }]
    : ROUTES.flatMap((r) => r.states.map((state) => ({ path: r.path, state, extra: null })));

  for (const viewport of VIEWPORTS) {
    for (const job of jobs) {
      const query = [job.state ? `state=${job.state}` : null, job.extra].filter(Boolean).join("&");
      const url = server.baseUrl + job.path + (query ? `?${query}` : "");
      const context = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true });
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "networkidle" });
      if (SETTINGS.length) {
        await page.waitForFunction(async () => (await window.__xoworoni?.db.patients.count()) === 5, null, { timeout: 30_000 });
        await page.evaluate((keys) => {
          const s = { largerText: false, largerPictures: false, highContrast: false, slowerSpeech: false, louderVibrate: false, leftHanded: false, noCameraMic: false };
          for (const k of keys) s[k] = true;
          return window.__xoworoni.db.patients.update("joymoti", { settings: s });
        }, SETTINGS);
        await page.reload({ waitUntil: "networkidle" });
      }
      // The first load in a fresh browser seeds the database; patient screens appear once their data is read.
      await page.waitForFunction(() => [...document.querySelectorAll("[data-patient-shell]")].some((e) => e.checkVisibility()), null, {
        timeout: 30_000,
      });
      await page.waitForTimeout(300);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => [...document.images].every((i) => i.complete), null, { timeout: 60_000 });
      const failures = await page.evaluate(auditPage);
      pagesChecked++;
      for (const f of failures) {
        lines.push({
          rule: f.rule,
          text: `${job.path}  state=${job.state ?? "-"}  ${viewport.width}x${viewport.height}  ${f.rule} ${f.check}  ${f.element}  ${f.value}`,
        });
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}

for (const l of lines) console.log(l.text);

if (SELFTEST) {
  const caught = lines.some((l) => l.rule === "T1");
  console.log(caught ? "\nSELFTEST PASS: the 60px button was reported under rule T1." : "\nSELFTEST FAIL: the 60px button was not reported.");
  process.exit(caught ? 0 : 1);
}

console.log(`\naudit:elderly ${lines.length ? "FAIL" : "PASS"}: ${pagesChecked} page states checked, ${lines.length} failure(s).`);
process.exit(lines.length ? 1 : 0);
