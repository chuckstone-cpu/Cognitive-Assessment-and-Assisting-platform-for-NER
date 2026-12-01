// Checks for tasks A7 (judgment), A8 (drum) and A9 (drawing), in a real browser with mouse and touch.
//   npm run test:games

import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { port: 5193, strictPort: false } });
await server.listen();
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const browser = await chromium.launch();

const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};
const info = (label, value) => console.log(`INFO  ${label}: ${typeof value === "string" ? value : JSON.stringify(value)}`);

const visibleShell = `[...document.querySelectorAll("[data-patient-shell]")].find((e) => e.checkVisibility())`;
async function open(page, query) {
  await page.goto(`${base}/p/session?${query}`, { waitUntil: "networkidle" });
  await page.waitForFunction(() => [...document.querySelectorAll("[data-patient-shell]")].some((e) => e.checkVisibility()), null, { timeout: 30_000 });
}
async function centre(page, selector, index = 0) {
  const box = await page.evaluate(
    ([sel, i, shell]) => {
      const el = [...eval(shell).querySelectorAll(sel)][i];
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    },
    [selector, index, visibleShell],
  );
  if (!box) throw new Error(`not found: ${selector} #${index}`);
  return box;
}
async function click(page, selector, index = 0) {
  const { x, y } = await centre(page, selector, index);
  await page.mouse.click(x, y);
}
const clickMain = (page) => click(page, "footer > div:last-child button");
const lastResult = (page) => page.evaluate(() => window.__xoworoni?.lastResult);
const attr = (page, sel, name) => page.locator(sel).first().getAttribute(name);

try {
  // ---------------- A7 judgment ----------------
  console.log("\n== A7 judgment ==");
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });

    // Choices wake up only after the question has been spoken. A fake speech engine holds the question
    // "playing" until the test ends it, so the moment before it ends can be checked.
    {
      const c = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await c.addInitScript(() => {
        window.__utterances = [];
        const fake = {
          getVoices: () => [{ lang: "bn-IN", name: "fake test voice" }],
          speak: (u) => window.__utterances.push(u),
          cancel: () => {},
          addEventListener: () => {},
          removeEventListener: () => {},
        };
        Object.defineProperty(window, "speechSynthesis", { value: fake, configurable: true });
        window.SpeechSynthesisUtterance = class {
          constructor(text) {
            this.text = text;
          }
        };
      });
      const p = await c.newPage();
      await open(p, "state=judgment&scenario=J1");
      await p.waitForTimeout(800);
      const early = await attr(p, "[data-screen=judgment]", "data-active");
      const spokenBefore = await p.evaluate(() => window.__utterances.length);
      await click(p, '[data-kind="key"] [data-choice]');
      await p.waitForTimeout(500);
      const chosenEarly = await p.locator('[data-choice][data-selected="true"]').count();
      const spokenAfter = await p.evaluate(() => window.__utterances.length);
      await p.evaluate(() => window.__utterances.at(-1).onend?.());
      await p.waitForTimeout(100);
      const later = await attr(p, "[data-screen=judgment]", "data-active");
      await p.waitForTimeout(600);
      await click(p, '[data-kind="key"] [data-choice]');
      await p.waitForTimeout(100);
      const chosenLater = await p.locator('[data-choice][data-selected="true"]').count();
      info("judgment choices", { activeWhileQuestionPlays: early, chosenByEarlyTouch: chosenEarly, questionReplayed: spokenAfter > spokenBefore, activeAfterQuestionEnds: later, chosenAfter: chosenLater });
      check(
        "choices are inactive until the question has been spoken (an early touch replays it), then a touch chooses",
        early === "false" && chosenEarly === 0 && spokenAfter > spokenBefore && later === "true" && chosenLater === 1,
      );
      await c.close();
    }

    const play = async (steps) => {
      await open(page, "state=judgment&scenario=J1");
      await page.waitForSelector('[data-screen=judgment][data-active="true"]', { timeout: 15_000 });
      await page.waitForTimeout(600);
      let prompted = false;
      for (const s of steps) {
        if (s === "done") {
          await clickMain(page);
          await page.waitForTimeout(700);
          prompted ||= (await page.locator('[data-screen=judgment][data-prompted="true"]').count()) > 0;
        } else {
          await click(page, `[data-kind="${s}"] [data-choice]`);
          await page.waitForTimeout(250);
        }
      }
      await page.waitForSelector("[data-screen=outro]", { timeout: 5000 });
      return { result: await lastResult(page), prompted };
    };

    const cases = [
      { name: "key + extra, unprompted", steps: ["key", "extra", "done"], score: 4, prompted: false },
      { name: "key only, then extra after the prompt", steps: ["key", "done", "extra", "done"], score: 3, prompted: true },
      { name: "extra only", steps: ["extra", "done", "done"], score: 2, prompted: true },
      { name: "unsafe only", steps: ["unsafe", "done"], score: 0, prompted: false },
    ];
    for (const c of cases) {
      const { result, prompted } = await play(c.steps);
      info(`J1 ${c.name}`, { score: result.raw.score, picks: result.raw.picks, prompted: result.raw.prompted, correct: result.correct });
      check(`J1 ${c.name} = ${c.score}`, result.raw.score === c.score && prompted === c.prompted, `prompt shown: ${prompted}`);
    }

    // The prompt is asked only once.
    {
      await open(page, "state=judgment&scenario=J1");
      await page.waitForSelector('[data-screen=judgment][data-active="true"]', { timeout: 15_000 });
      await page.waitForTimeout(600);
      await click(page, '[data-kind="extra"] [data-choice]');
      await page.waitForTimeout(250);
      await clickMain(page);
      await page.waitForTimeout(700);
      await clickMain(page);
      await page.waitForSelector("[data-screen=outro]", { timeout: 5000 });
      check("the anything-else prompt is asked once, then Done finishes", true);
    }

    // A second touch unchooses.
    {
      await open(page, "state=judgment&scenario=J2");
      await page.waitForSelector('[data-screen=judgment][data-active="true"]', { timeout: 15_000 });
      await page.waitForTimeout(600);
      await click(page, '[data-kind="key"] [data-choice]');
      await page.waitForTimeout(700);
      await click(page, '[data-kind="key"] [data-choice]');
      await page.waitForTimeout(200);
      check("a second touch unchooses", (await page.locator('[data-choice][data-selected="true"]').count()) === 0);
    }

    // All eight scenarios: right photo, right number of options and icons.
    const expected = {
      J1: ["highway", "Eye,Hourglass,Users,Zap"],
      J2: ["elephants_crossing", "Hand,Megaphone,Footprints,Mountain"],
      J3: ["bamboo_bridge", "Footprints,Grab,Zap,Package"],
      J4: ["flood_home", "ArrowUpFromLine,Phone,Waves,GlassWater"],
      J5: ["hearth", "FlameKindling,Users,DoorOpen,Shirt"],
      J6: ["lantern", "Moon,MoveHorizontal,BedDouble"],
      J7: ["level_crossing", "Hourglass,Eye,ArrowDownToLine"],
      J8: ["pond", "CookingPot,Droplets,GlassWater"],
    };
    let allOk = true;
    for (const [id, [photo, icons]] of Object.entries(expected)) {
      await open(page, `state=judgment&scenario=${id}`);
      const shownPhoto = await attr(page, "[data-scenario-photo]", "data-scenario-photo");
      const shownIcons = await page.evaluate(() => [...document.querySelectorAll("[data-icon]")].map((e) => e.dataset.icon));
      const helpIcons = await page.locator("[data-screen=judgment] svg.lucide-circle-help").count();
      const ok = shownPhoto === photo && shownIcons.slice().sort().join(",") === icons.split(",").sort().join(",") && helpIcons === 0;
      allOk &&= ok;
      if (!ok) info(`${id} mismatch`, { shownPhoto, shownIcons, helpIcons });
    }
    check("all eight scenarios show the right photo and icons (no fallback icon)", allOk);

    // A new order on each play.
    const orders = new Set();
    for (let i = 0; i < 6; i++) {
      await open(page, "state=judgment&scenario=J1&order=random");
      orders.add(await page.evaluate(() => [...document.querySelectorAll("[data-icon]")].map((e) => e.dataset.icon).join(",")));
    }
    info("J1 option orders over six plays", [...orders]);
    check("options come in a different order on each play", orders.size >= 3, `${orders.size} different orders in 6 plays`);
    await page.close();
  }

  // ---------------- A8 drum ----------------
  console.log("\n== A8 drum ==");
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
    await ctx.addInitScript(() => {
      const Orig = window.AudioContext;
      window.__audio = [];
      window.AudioContext = class extends Orig {
        constructor(...a) {
          super(...a);
          window.__audio.push({ ctx: this, createdAfterTouch: navigator.userActivation?.hasBeenActive ?? null });
        }
      };
    });
    const page = await ctx.newPage();
    await open(page, "state=intro-praxis");
    await page.evaluate(() => {
      window.__lit = [];
      new MutationObserver(() => {
        const lit = document.querySelector('[data-pad][data-lit="true"]')?.dataset.pad ?? null;
        if (lit && window.__lit.at(-1)?.pad !== lit) window.__lit.push({ pad: lit, at: performance.now() });
        if (!lit && window.__lit.length && window.__lit.at(-1).pad !== null) window.__lit.push({ pad: null, at: performance.now() });
      }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["data-lit"] });
    });
    const audioBefore = await page.evaluate(() => window.__audio.length);
    await page.waitForTimeout(600);
    await clickMain(page); // "let's start": the first touch
    await page.waitForSelector("[data-screen=drum-play]", { timeout: 15_000 });
    const lit = (await page.evaluate(() => window.__lit)).filter((x) => x.pad);
    const gaps = lit.slice(1).map((x, i) => Math.round(x.at - lit[i].at));
    info("demo pads lit, in order", lit.map((x) => x.pad));
    info("demo gaps (ms)", gaps);
    check(
      "the demo alternates left and right at 100 bpm for six beats",
      lit.length === 6 && lit.every((x, i) => x.pad === (i % 2 === 0 ? "left" : "right")) && gaps.every((g) => g >= 550 && g <= 700),
    );
    const audio = await page.evaluate(() => window.__audio.map((a) => ({ state: a.ctx.state, createdAfterTouch: a.createdAfterTouch })));
    info("audio before the first touch / after", { before: audioBefore, after: audio });
    check("drum sound starts only after the first touch", audioBefore === 0 && audio.length >= 1 && audio.every((a) => a.createdAfterTouch !== false));

    // Two fingers at once count as two taps.
    await open(page, "state=drum-play");
    await page.waitForTimeout(700);
    const cdp = await ctx.newCDPSession(page);
    const L = await centre(page, '[data-pad="left"]');
    const R = await centre(page, '[data-pad="right"]');
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: L.x, y: L.y, id: 1 }, { x: R.x, y: R.y, id: 2 }] });
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await page.waitForTimeout(200);
    check("two fingers at once count as two taps", (await attr(page, "[data-taps]", "data-taps")) === "2");

    // A steady, alternating ten seconds scores 2.
    await open(page, "state=drum-play");
    await page.waitForTimeout(700);
    for (let i = 0; i < 14; i++) {
      const p = i % 2 === 0 ? L : R;
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y, id: 1 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(600);
    }
    await page.waitForSelector("[data-screen=outro]", { timeout: 15_000 });
    const r = await lastResult(page);
    info("drum result", { score: r.raw.score, metrics: r.raw.metrics, correct: r.correct });
    check("the play ends quietly after ten seconds and a steady alternation scores 2", r.raw.score === 2 && r.raw.metrics.alternation === 1);
    await ctx.close();
  }

  // ---------------- A9 drawing ----------------
  console.log("\n== A9 drawing ==");
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: true });
    const page = await ctx.newPage();
    const dotXY = async (c, r) => {
      const g = await page.evaluate(() => {
        const s = document.querySelector("[data-draw-grid]");
        const b = s.getBoundingClientRect();
        return { x: b.x, y: b.y, spacing: Number(s.dataset.spacing), margin: Number(s.dataset.margin), border: 3 };
      });
      return { x: g.x + g.border + g.margin + c * g.spacing, y: g.y + g.border + g.margin + r * g.spacing };
    };
    const tapDot = async (c, r) => {
      const p = await dotXY(c, r);
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(120);
    };
    const state = async () => ({ lines: Number(await attr(page, "[data-screen=drawing]", "data-lines")), pending: await attr(page, "[data-screen=drawing]", "data-pending") });

    await open(page, "state=drawing");
    await page.waitForTimeout(600);
    await tapDot(0, 1);
    const afterFirst = await state();
    const ring = await page.locator("[data-pending-ring]").count();
    await page.waitForTimeout(1500);
    const stillRinged = await state();
    await tapDot(2, 1);
    const afterSecond = await state();
    check(
      "touch one dot then another draws a line, no dragging; the first dot stays ringed until the second touch",
      afterFirst.pending === "0,1" && ring === 1 && stillRinged.pending === "0,1" && afterSecond.lines === 1 && afterSecond.pending === "",
    );
    await tapDot(0, 3);
    await tapDot(0, 3);
    const cancelled = await state();
    check("touching the same dot again cancels", cancelled.pending === "" && cancelled.lines === 1);

    // Drag with the mouse, a slightly wobbly end still lands on the dot.
    const a = await dotXY(1, 0);
    const b = await dotXY(3, 0);
    await page.mouse.move(a.x, a.y);
    await page.mouse.down();
    await page.mouse.move((a.x + b.x) / 2, a.y + 15, { steps: 5 });
    await page.mouse.move(b.x + 10, b.y + 8, { steps: 5 });
    await page.mouse.up();
    await page.waitForTimeout(150);
    check("dragging from dot to dot draws a line (mouse)", (await state()).lines === 2);

    // Touch: tap, tap.
    const cdp = await ctx.newCDPSession(page);
    const touchTap = async (c, r) => {
      const p = await dotXY(c, r);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: p.x, y: p.y, id: 1 }] });
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await page.waitForTimeout(120);
    };
    await touchTap(3, 0);
    await touchTap(3, 2);
    check("touch works too (tap, tap)", (await state()).lines === 3);

    // Undo.
    await page.waitForTimeout(600);
    await click(page, "[data-screen=drawing] button");
    await page.waitForTimeout(150);
    check("Undo removes the last line", (await state()).lines === 2);

    // A diagonal, long line is allowed and stored as drawn.
    await tapDot(0, 0);
    await tapDot(3, 3);
    check("a long diagonal line is allowed", (await state()).lines === 3);
    await page.waitForTimeout(600);
    await clickMain(page);
    await page.waitForSelector("[data-screen=outro]");
    const practice = await lastResult(page);
    const stored = practice.raw.lines.map((l) => `${l.from.join(",")}-${l.to.join(",")}`);
    info("lines stored", stored);
    check("a line over a middle dot is stored as drawn, not split", stored.includes("0,1-2,1") && stored.includes("0,0-3,3"));

    // The whole cube, with the front top edge drawn as two halves.
    await open(page, "state=drawing");
    await page.waitForTimeout(600);
    const cubeLines = [
      [[0, 1], [1, 1]], [[1, 1], [2, 1]], [[2, 1], [2, 3]], [[2, 3], [0, 3]], [[0, 3], [0, 1]],
      [[1, 0], [3, 0]], [[3, 0], [3, 2]], [[3, 2], [1, 2]], [[1, 2], [1, 0]],
      [[0, 1], [1, 0]], [[2, 1], [3, 0]], [[2, 3], [3, 2]], [[0, 3], [1, 2]],
    ];
    for (const [p, q] of cubeLines) {
      await tapDot(...p);
      await tapDot(...q);
    }
    await page.waitForTimeout(600);
    await clickMain(page);
    await page.waitForSelector("[data-screen=outro]");
    const cube = await lastResult(page);
    info("cube result", { score: cube.raw.score, cube: cube.raw.cube, lines: cube.raw.lines.length, pauses: cube.raw.pauses.length, correct: cube.correct });
    check("a cube drawn on screen (one edge in two halves) scores 3", cube.raw.score === 3);
    await ctx.close();
  }

  // ---------------- A10 body ----------------
  console.log("\n== A10 body ==");
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    const tapFigure = async (vx, vy) => {
      const p = await page.evaluate(([x, y]) => {
        const r = document.querySelector("[data-body-figure]").getBoundingClientRect();
        return { x: r.x + (x / 300) * r.width, y: r.y + (y / 520) * r.height };
      }, [vx, vy]);
      await page.mouse.click(p.x, p.y);
      await page.waitForTimeout(800); // the gold ring stays 600ms
    };
    const helper = async (which) => {
      await click(page, "[data-helper-strip] button", which === "did" ? 0 : 1);
      await page.waitForTimeout(700);
    };
    // Five correct: four "did it", then the figure's left knee at (173, 365).
    await open(page, "state=body-helper");
    await page.waitForTimeout(700);
    for (let i = 0; i < 4; i++) await helper("did");
    const figureCommand = await attr(page, "[data-screen=body-figure]", "data-command");
    const height = await page.evaluate(() => document.querySelector("[data-body-figure]").getBoundingClientRect().height);
    await tapFigure(173, 365);
    await page.waitForSelector("[data-screen=outro]", { timeout: 5000 });
    let r = await lastResult(page);
    info("five correct", { commands: r.raw.commands.map((c) => `${c.command}:${c.correct}`), score: r.raw.score, helperAssisted: r.helperAssisted });
    check("tapping (173, 365) on the figure answers the left knee correctly", figureCommand === "body.cmd.figLeftKnee" && r.raw.commands[4].correct === true && r.raw.commands[4].part === "leftKnee");
    check("the game stops after five correct", r.raw.stoppedAfter === 5 && r.raw.score === 5);
    check("the figure is drawn about 440px tall on 1280x800", Math.round(height) === 440, `${Math.round(height)}px`);
    check("helper answers are recorded as assisted", r.helperAssisted === true);

    // Never five correct: all eight commands are given. The right knee (127, 365) is not the left knee.
    await open(page, "state=body-helper");
    await page.waitForTimeout(700);
    for (let i = 0; i < 4; i++) await helper("didnot");
    await tapFigure(127, 365);
    for (let i = 0; i < 3; i++) await tapFigure(150, 300);
    await page.waitForSelector("[data-screen=outro]", { timeout: 5000 });
    r = await lastResult(page);
    info("never correct", { commands: r.raw.commands.map((c) => `${c.command}:${c.part ?? c.method}:${c.correct}`), score: r.raw.score });
    check("tapping (127, 365) is recorded as the right knee, not correct", r.raw.commands[4].part === "rightKnee" && r.raw.commands[4].correct === false);
    check("without five correct, all eight commands are given", r.raw.stoppedAfter === 8 && r.raw.score === 0);
    await ctx.close();
  }

  // ---------------- A11 animal names ----------------
  console.log("\n== A11 animal names ==");
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await open(page, "state=play-language");
    await page.waitForTimeout(3500);
    const cuesAfter3s = await page.locator("[data-cue]").count();
    check("the cue photos stay until the first name (still there after 3.5 s)", cuesAfter3s === 3);
    const ringOutside = await page.evaluate(() => [...document.querySelectorAll("[data-time-ring]")].filter((e) => !e.closest("[data-helper-strip]")).length);
    check("the time ring is only in the helper strip", ringOutside === 0 && (await page.locator("[data-helper-strip] [data-time-ring]").count()) === 1);
    await click(page, "[data-helper-strip] button", 0);
    await page.waitForTimeout(300);
    check("the cue photos go once a name is counted", (await page.locator("[data-cue]").count()) === 0);
    // Quick counting (one name every 300 ms) must not lose presses.
    for (let i = 1; i < 8; i++) {
      await click(page, "[data-helper-strip] button", 0);
      await page.waitForTimeout(300);
    }
    await page.waitForSelector("[data-screen=outro]", { timeout: 5000 });
    const r = await lastResult(page);
    info("animal names via +1", { count: r.raw.count, score: r.raw.score, endedBy: r.raw.endedBy, helperAssisted: r.helperAssisted });
    check("eight names end the game early with 8 points", r.raw.score === 8 && r.raw.endedBy === "eight");

    await page.evaluate(() => {
      const raw = localStorage.getItem("xoworoni.demo");
      const cur = raw ? JSON.parse(raw) : { state: {}, version: 0 };
      cur.state.engines = { ...(cur.state.engines ?? { camera: true, mic: true }), simulateAnimals: true };
      localStorage.setItem("xoworoni.demo", JSON.stringify(cur));
    });
    await open(page, "state=play-language");
    await page.waitForTimeout(7000);
    const simulated = Number(await attr(page, "[data-screen^=language]", "data-count"));
    check("simulate mode counts names by itself", simulated >= 1, `${simulated} in 7 s`);
    await ctx.close();
  }

  // ---------------- A12 album ----------------
  console.log("\n== A12 memory album ==");
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(`${base}/p/album`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-screen=album-list]", { timeout: 30_000 });
    const list = await attr(page, "[data-screen=album-list]", "data-albums");
    const covers = await page.evaluate(() => [...document.querySelectorAll("[data-album-cover] [data-pack-image]")].map((e) => e.dataset.packImage));
    info("albums and covers", { list, covers });
    check(
      "four albums with the listed covers, no family album without photos",
      list === "album.home,album.bihu,album.food,album.places" && covers.join(",") === "village_house,bihu_dance,jolpan,brahmaputra",
    );
    const expected = {
      "album.home": "village_house,mud_house,chang_ghar,dheki,taat_xaal,weaving,jakoi_fishing,hearth,pond,paddy_green,goat,bicycle_load",
      "album.bihu": "bihu_dance,bihu_children,meji,dhol_pepa,japi,gamosa,pitha,til_pitha",
      "album.food": "tea_cup,jolpan,thali,laru,tamul_paan,fish,kaji_nemu,rice_plate",
      "album.places": "tea_garden,tea_plucking,brahmaputra,boat_sunset,ferry,paddy_gold,market,namghar,kamakhya,majuli_satra,majuli_mask,rang_ghar,sivadol",
    };
    let orderOk = true;
    for (const [key, ids] of Object.entries(expected)) {
      const n = ids.split(",").length;
      await page.goto(`${base}/p/album?album=${key}&i=0`, { waitUntil: "networkidle" });
      await page.waitForSelector("[data-screen=album-view]");
      await page.waitForTimeout(600);
      const seen = [];
      for (let i = 0; i < n; i++) {
        seen.push(await attr(page, "[data-screen=album-view]", "data-picture"));
        await click(page, "[data-screen=album-view] > div button", 0); // the next arrow
        await page.waitForTimeout(650);
      }
      const back = await attr(page, "[data-screen=album-view]", "data-picture");
      const ok = seen.join(",") === ids && back === ids.split(",")[0];
      if (!ok) info(`${key} order`, seen);
      orderOk &&= ok;
    }
    check("each album shows its pictures in the listed order, and wraps round", orderOk);
    const prompts = [];
    for (const i of [0, 1]) {
      await page.goto(`${base}/p/album?album=album.bihu&i=${i}`, { waitUntil: "networkidle" });
      await page.waitForSelector("[data-screen=album-view]");
      prompts.push(await page.locator("[data-instruction]").textContent());
    }
    info("prompts on pictures 1 and 2", prompts);
    check("prompts alternate between the two album prompts", prompts[0] !== prompts[1]);

    // A family photo (a test blob in this test browser only; nothing is seeded) makes "My family" appear.
    await page.evaluate(async () => {
      const blob = await (await fetch("/packs/assam/img/japi.jpg")).blob();
      await window.__xoworoni.db.familyPhotos.add({ id: "test-photo", patientId: "joymoti", name: "Test photo", relationship: "test", blob, addedAt: "2026-12-01T10:00:00" });
    });
    await page.goto(`${base}/p/album`, { waitUntil: "networkidle" });
    await page.waitForSelector("[data-screen=album-list]");
    check("the family album appears once a family photo exists", (await attr(page, "[data-screen=album-list]", "data-albums")).endsWith("album.family"));
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}

const failed = results.filter((ok) => !ok).length;
console.log(`\ntest:games ${failed ? "FAIL" : "PASS"}: ${results.length - failed} of ${results.length} checks passed.`);
process.exit(failed ? 1 : 0);
