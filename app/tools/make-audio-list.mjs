// Task C4: writes content/packs/<pack>/audio-script.csv, one row per key that speak() is called with in the
// patient and family areas, with the Assamese text to record. A native speaker (or Bhashini TTS) records each
// row as public/packs/<pack>/audio/<key>.mp3; speak() then plays the recording instead of a browser voice.
//   npm run audio-list            (writes the CSV and prints a summary)
//
// How keys are found:
//   1. Pack string keys written literally where speech starts (instruction=, say(, textKey=, speakKey=,
//      promptKey), and `key: "..."` entries in files that read them out with SpeakSmall.
//   2. Keys made from pack data at runtime: game intros, body commands, judgment questions and options,
//      memory pictures, album pictures (label plus prompt), care-lesson steps.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const appDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(appDir, "src");
const { createServer } = await import("vite");
const server = await createServer({ root: appDir, logLevel: "error", server: { middlewareMode: true }, appType: "custom" });

try {
  const { defaultPack: pack } = await server.ssrLoadModule("/src/pack/index.ts");
  const { STEPS } = await server.ssrLoadModule("/src/games/steps.ts");
  const { COMMANDS } = await server.ssrLoadModule("/src/games/body/hits.ts");

  /** key -> { text, source } (first place it was found) */
  const rows = new Map();
  const add = (key, text, source, note = "") => {
    if (!rows.has(key)) rows.set(key, { text, source, note });
  };
  const fromStrings = (key, source) => {
    const entry = pack.strings[key];
    if (!entry) return false;
    const todo = entry.as === "TODO-AS";
    const vars = [...entry.en.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
    const notes = [todo ? "Assamese not written yet: translate from the English first" : "", vars.length ? `contains a name or number ({${vars.join("}, {")}}): record without it or skip` : ""].filter(Boolean);
    add(key, todo ? `[English] ${entry.en}` : entry.as, source, notes.join("; "));
    return true;
  };

  // 1. Literal keys in the code.
  const files = [];
  const walk = (dir) => {
    for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, f.name);
      if (f.isDirectory()) {
        if (!["dev", "clinic", "asha"].includes(f.name)) walk(p); // clinic and ASHA screens are not spoken
      } else if (/\.(tsx?|ts)$/.test(f.name) && !/\.test\./.test(f.name)) files.push(p);
    }
  };
  for (const d of ["features", "games", "design"]) walk(path.join(srcDir, d));
  const spokenLine = /instruction|say\(|textKey|speakKey|promptKey/;
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    const rel = path.relative(appDir, file).replaceAll("\\", "/");
    const usesSpeakSmall = text.includes("<SpeakSmall");
    const whyLabels = text.includes("${o.label}.why");
    text.split("\n").forEach((line, i) => {
      const literals = [...line.matchAll(/["'`]([a-z][\w]*(?:\.[\w]+)+)["'`]/g)].map((m) => m[1]);
      const where = `${rel}:${i + 1}`;
      if (spokenLine.test(line)) for (const k of literals) fromStrings(k, where);
      if (usesSpeakSmall && /\bkey:\s*["']/.test(line)) for (const k of literals) fromStrings(k, where);
      if (whyLabels && /\blabel:\s*["']/.test(line)) for (const k of literals) fromStrings(`${k}.why`, where);
    });
  }

  // 2. Keys built from pack data.
  for (const s of STEPS) fromStrings(s.introKey, "games/steps.ts");
  for (const c of COMMANDS) fromStrings(c.key, "games/body/hits.ts");
  for (const sc of pack.judgmentScenarios) {
    add(`judgment.${sc.id}.question`, sc.question.as, "pack judgment scenarios");
    sc.options.forEach((o, i) => add(`judgment.${sc.id}.${i}`, o.label.as, "pack judgment scenarios"));
  }
  for (const set of pack.memorySets) for (const id of set.targets) add(`asset.${id}`, pack.assets[id]?.label_as ?? id, `pack memory set ${set.id}`);
  const prompts = [pack.strings["album.prompt.remember"].as, pack.strings["album.prompt.tell"].as];
  for (const album of pack.albums) {
    album.pictures.forEach((id, i) => add(`album.${id}`, `${pack.assets[id]?.label_as ?? id}। ${prompts[i % 2]}`, `pack album ${album.key}`));
  }
  for (const lesson of pack.lessons) {
    lesson.steps.forEach((st, i) => add(`lesson.${lesson.id}.${i + 1}`, st.as, `pack lesson ${lesson.id}`));
    add(`lesson.${lesson.id}.try`, lesson.tryToday.as, `pack lesson ${lesson.id}`);
  }

  const keys = [...rows.keys()].sort();
  const csv = (v) => `"${String(v).replaceAll('"', '""')}"`;
  const out = ["key,text_as,note,found_in", ...keys.map((k) => [k, rows.get(k).text, rows.get(k).note, rows.get(k).source].map(csv).join(","))].join("\n") + "\n";
  const target = path.join(appDir, "..", "content", "packs", pack.id, "audio-script.csv");
  fs.writeFileSync(target, out, "utf8");
  const todo = keys.filter((k) => rows.get(k).note.startsWith("Assamese not written")).length;
  const withVars = keys.filter((k) => rows.get(k).note.includes("contains a name")).length;
  const recorded = keys.filter((k) => pack.audioClips.includes(k)).length;
  console.log(`audio-list: ${keys.length} spoken keys written to ${path.relative(path.join(appDir, ".."), target).replaceAll("\\", "/")}`);
  console.log(`            ${todo} still need an Assamese translation, ${withVars} contain a name or number, ${recorded} already recorded.`);
  console.log("            Family photo names are typed by the guardian, so they cannot be recorded ahead and are not listed.");
} finally {
  await server.close();
}
