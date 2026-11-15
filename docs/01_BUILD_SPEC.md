# 01. Build spec

Project: **Xoworoni** (সোঁৱৰণী, Assamese for "remembrance").
Problem statement: **SIH26003**, "AI-Based Cognitive Gaming and Memory Assistance Platform for Elderly Dementia Patients in North Eastern Region (NER)", Ministry of Development of North Eastern Region. Category: Software.
This build: a working prototype for **one state, Assam**, structured so other states are added as content packs.

Read this file, then `02_ASSAM_PACK.md`, then `04_ELDERLY_UI_GUIDELINES.md`, then `03_TASKS.md`.

`04_ELDERLY_UI_GUIDELINES.md` is binding for the patient area. Where it and this file disagree, it wins.

---

## 1. Working rules (follow exactly)

These rules exist because the human reviews every step and needs to catch mistakes early.

1. **One task at a time.** Tasks are in `03_TASKS.md`, in order. Do not start a task until the human replies `next` to the previous report.
2. **Report after every task** in the format in section 1.1. Then stop.
3. **Never invent, generate, hotlink or search for images.** The only photographs allowed are the files listed in `content/packs/assam/assets-manifest.json`, downloaded by `tools/fetch-assets.mjs`. If a screen needs a picture that is not in the manifest, use an icon from `lucide-react` inside an `IconTile` (section 6.4) and list it under "Gaps" in the report. Do not substitute a different photo.
4. **Never use placeholder image services** (picsum, unsplash source, placehold.co, via.placeholder) or emoji as pictures.
5. **Every photograph on screen must come through the `PackImage` component** (section 6.4) so that the label, crop and credit always match the manifest.
6. **Do not change the scope, stack, colours, fonts or content** given in these documents. If something is wrong or impossible, stop and say so in the report under "Blocked / questions". Do not work around it silently.
7. **Assamese text is copied, never composed.** Use the strings in `02_ASSAM_PACK.md` exactly. If a string is missing, add the English string, mark the Assamese value as `"TODO-AS"`, and list it in the report. Do not machine-translate.
8. **Be honest in the UI about what is simulated.** Anything simulated or mocked carries a small `SIMULATED` chip (section 6.3). The list of what is real and what is simulated is in section 3.
9. **Verify before reporting.** Run the build, run the tests, open the screens at 1280x800, take the screenshots. A report that says "should work" is not acceptable.
10. **Keep `PROGRESS.md` up to date** (section 1.2).

### 1.1 Report format (use for every task)

```text
## Report: <task id> <task name>

Status: DONE | DONE WITH GAPS | BLOCKED

What I built
- <3 to 8 short bullets, plain words, what a user can now see or do>

Files
- Added: <paths>
- Changed: <paths>

How to check it yourself
1. <exact command, e.g. npm run dev --prefix app>
2. <exact URL, e.g. http://localhost:5173/dev/assets>
3. <what you should see, concretely>

Screenshots
- reports/<task id>/<name>.png : <what it shows>

Elderly-UI audit (patient-area tasks only)
- npm run audit:elderly : PASS | FAIL (<paste failures>)
- Checklist from 04_ELDERLY_UI_GUIDELINES.md section 13: <pasted, each line ticked or explained with the rule id>

Acceptance checks
- [x] <check copied from 03_TASKS.md> : <how I verified>
- [ ] <any check that did not pass> : <why>

Deviations from the spec
- <anything done differently and why, or "None">

Gaps
- <missing images, TODO-AS strings, anything stubbed, or "None">

Blocked / questions
- <or "None">

Next task
- <id and name>: <2 to 4 bullets on exactly what I will do, which files I will touch>

Waiting for "next".
```

### 1.2 PROGRESS.md

Keep one file at the repo root. One line per task: id, name, status, date, link to the screenshot folder. Add a section "Open gaps" that carries forward every gap until it is closed.

### 1.3 Screenshots

Set up Playwright in task A0. `npm run shots -- <task id>` runs `app/tools/shots.mjs`, which opens the routes listed for that task at **1280x800** and saves PNGs to `reports/<task id>/`. Each task in `03_TASKS.md` says which routes to capture. Look at each screenshot yourself before reporting: check that text is not clipped, pictures are the right subject, and nothing overflows.

---

## 2. What we are building and for whom

The submitted plan replaces a naive "games plus dashboard" idea with six commitments. The prototype has to make each one visible.

| # | Commitment in the submitted plan | What the judge sees in the prototype |
|---|---|---|
| 1 | Scoring by Item Response Theory and adaptive testing, not Elo | Each game picks its next item from the player's current ability estimate. The clinic view shows an ability curve with an error band per domain. |
| 2 | Games mapped to the six RUDAS domains, culturally neutral | Six games, one per RUDAS item, producing a score out of 30 with an education-adjusted flag. All content is Assamese village life. |
| 3 | Voice analysed as acoustic biomarkers, not speech-to-text | The animal-naming game shows live pitch and pause detection, and the clinic view trends jitter, shimmer and pause time. No transcription anywhere. |
| 4 | Delay-tolerant sync with the ASHA worker as data mule | A sync screen shows encrypted bundles moving tablet, ASHA phone, clinic with no internet. |
| 5 | Guardian consent (DPDP Act 2023, MHCA 2017), ABHA, FHIR R4 | A guardian onboarding wizard with granular consent, a consent ledger, and a FHIR R4 export of the session. |
| 6 | Exception-based triage and family training (CBR), no dashboards for ASHAs | The ASHA screen is a short list of alerts only. The family app has short care lessons. |

Four kinds of user, four areas of the app:

| Role | Device | Needs |
|---|---|---|
| Patient (older adult, often not literate, may have poor sight or hearing) | Government tablet, landscape | One thing per screen, large pictures, voice, no reading required |
| Guardian (co-resident family member) | Same tablet or own phone | Consent, family photo album, short care lessons, simple progress |
| ASHA worker | Own phone | Alerts only, and a one-tap sync when visiting |
| Clinician at PHC / district hospital | Desktop browser | Per-patient domain scores, trends, exportable record |

---

## 3. Real, simulated, mocked

Build exactly this. Do not upgrade a simulated item to real or the reverse without asking.

| Feature | Prototype level | Notes |
|---|---|---|
| Six games, touch interaction, Assam content | **Real** | |
| Offline use (PWA, local database) | **Real** | Works with the network off after first load |
| 3PL IRT ability estimate and adaptive item choice | **Real maths, placeholder item parameters** | Parameters are hand-set, not calibrated. Chip: `UNCALIBRATED` on the clinic view |
| RUDAS-style score out of 30 | **Real scoring rules, digital proxy tasks** | Screening aid, not a diagnosis. Say so on every score screen |
| Acoustic features (pitch variability, jitter, shimmer, pauses, rate) | **Real, computed in the browser from the microphone** | Research-grade only. HNR is an approximation |
| Camera body-orientation check | **Real with MediaPipe Pose, with a tap fallback** | Video never leaves the device and is never stored |
| AES-256-GCM encryption of bundles | **Real** (WebCrypto) | |
| Bundle transport tablet to ASHA phone to clinic | **Simulated** | Real BLE / Wi-Fi Direct needs a native app. Bundles move between local stores, plus real export/import as a file |
| Bundle Protocol (RFC 9171) | **Simulated shape** | Bundle has source, destination, creation time, lifetime, payload, integrity hash. Not wire-compatible |
| ABHA number creation and verification | **Mocked** | Generates a correctly formatted 14-digit number locally. No NHA call |
| FHIR R4 export | **Real JSON, not submitted anywhere** | Valid `Bundle` with `Patient`, `Observation`, `DiagnosticReport`, `Consent` |
| Consent ledger | **Real, local** | Hash-chained entries, verifiable in the UI |
| Aadhaar vault | **Not built** | No Aadhaar is collected at all. Say so on the consent screen |
| Spoken Assamese prompts | **Phase A: browser speech if available, else silent with text. Phase C: recorded clips** | |
| Triage alerts | **Real rules on seeded and live data** | |
| 90 days of patient history | **Seeded** | Generated by a script so trends are visible in a demo |

---

## 4. Tech stack (fixed)

| Concern | Choice | Version rule |
|---|---|---|
| App type | Single-page PWA, runs in Chrome on Android tablet and on desktop | |
| Build | Vite + React + TypeScript | React 18, TypeScript strict |
| Styling | Tailwind CSS **3.4** with the tokens in section 6 | Do not install Tailwind 4 |
| Routing | `react-router-dom` 6 | |
| State | `zustand` | |
| Local database | `dexie` (IndexedDB) | |
| Offline | `vite-plugin-pwa` (precache app shell and `/packs/assam/img/*`) | |
| Charts | `recharts` | |
| Icons | `lucide-react` | |
| Fonts | `@fontsource/noto-sans-bengali` (Assamese script) and `@fontsource/atkinson-hyperlegible` (Latin). Self-hosted, no Google Fonts link | |
| Pose | `@mediapipe/tasks-vision`, model file copied into `app/public/models/` | Phase B |
| Audio analysis | Web Audio API, own code, no library | Phase B |
| Crypto | WebCrypto (`crypto.subtle`) | Phase C |
| Tests | `vitest` for engines, Playwright for screenshots | |

No backend. No accounts. No analytics. No network calls at runtime.

### 4.1 Repository layout

```text
/                               (this folder)
  START_HERE.md  PROGRESS.md
  docs/                         specs (do not edit except to fix typos the human approves)
  content/packs/assam/          source content for the pack (manifest, later strings)
  tools/fetch-assets.mjs        image downloader
  reports/<task id>/            screenshots per task
  app/                          the Vite project
    public/packs/assam/img/     downloaded photographs + ATTRIBUTION.md
    public/models/              MediaPipe model (Phase B)
    src/
      main.tsx  App.tsx  routes.tsx
      design/                   tokens.css, components (Button, Card, PackImage, ...)
      pack/                     pack loader, types, assam content (strings.ts, sets.ts, scenarios.ts)
      i18n/                     t() helper, language store
      features/
        patient/  guardian/  asha/  clinic/  dev/
      games/                    one folder per game + shared GameFrame
      engine/                   irt/, rudas/, acoustic/, pose/, triage/   (Phase B)
      data/                     db.ts (Dexie), seed.ts, types.ts
      sync/                     bundle.ts, crypto.ts, fhir.ts, consent.ts (Phase C)
    tools/shots.mjs
```

### 4.2 State packs

All state-specific things live in a pack: images, labels, strings, item sets, judgment scenarios, colours, motif. Code under `features/`, `games/` and `engine/` must not contain the word "Assam" or any Assamese string. They read from `usePack()`. Adding Meghalaya later means adding `content/packs/meghalaya/` and `src/pack/meghalaya/` and nothing else.

```ts
// src/pack/types.ts
export type Lang = "as" | "en";
export interface PackAsset {
  id: string; file: string; category: string;
  label_as: string; label_roman: string; label_en: string;
  must_show: string; uses: string[];
  source_page: string; license: string; author: string;
}
export interface Pack {
  id: string;                       // "assam"
  name: Record<Lang, string>;
  theme: { primary: string; surface: string; accent: string; positive: string; info: string; ink: string };
  assets: Record<string, PackAsset>;
  strings: Record<string, Record<Lang, string>>;
  memorySets: MemorySet[];          // 02_ASSAM_PACK section 5
  judgmentScenarios: Scenario[];    // 02_ASSAM_PACK section 6
  albums: Album[];                  // 02_ASSAM_PACK section 7
  lessons: Lesson[];                // 02_ASSAM_PACK section 8
}
```

---

## 5. Screen map

Target viewport **1280x800 landscape**. Everything must also work at 1024x600 and at 800x1280 portrait without horizontal scroll.

```text
/                     Role picker (demo landing)
/p                    Patient home
/p/session            Today's session (runs the six games in order)
/p/done               Session finished
/p/album              Memory album (reminiscence)
/g/onboarding         Guardian onboarding and consent wizard (5 steps)
/g                    Guardian home
/g/album              Manage family album
/g/learn              Care lessons list      /g/learn/:id   one lesson
/g/consent            Consent settings and ledger
/a                    ASHA alerts            /a/patient/:id  alert detail
/a/sync               Data-mule sync
/c                    Clinic patient list    /c/patient/:id  patient record (tabs)
/dev/assets           Asset review gallery
/dev/components       Design-system kitchen sink
/dev/console          Demo console
```

A persistent top-right control on every screen except inside a game: language toggle `অসমীয়া | English`. A small "Demo" link in the footer of non-patient screens goes to `/dev/console`.

---

## 6. Design system

The look: handloom cotton, gamosa red, muga gold, tea green. Warm and calm, never clinical white-and-blue, never childish. Flat surfaces, soft shadows, generous space. Real photographs carry the culture; decoration is limited to the gamosa border.

### 6.1 Tokens

Put these in `app/src/design/tokens.css` and mirror them in `tailwind.config.ts` (`theme.extend.colors`).

```css
:root {
  /* Assam pack theme */
  --c-primary:    #B3191F;  /* gamosa red: primary buttons, active states, border motif */
  --c-primary-ink:#FFFFFF;
  --c-surface:    #FBF7EF;  /* unbleached cotton: page background */
  --c-card:       #FFFFFF;
  --c-line:       #E6DDCB;  /* hairlines, card borders */
  --c-accent:     #C8962E;  /* muga gold: rewards, highlights. Never as text on light */
  --c-accent-soft:#F6E9C9;
  --c-positive:   #2F6B3A;  /* tea green: correct, done, safe */
  --c-positive-soft:#E3F0E2;
  --c-info:       #1F5E7A;  /* Brahmaputra blue: clinic, links, neutral info */
  --c-info-soft:  #E1EEF3;
  --c-warn:       #9A5B00;  /* amber-brown: alerts that need attention */
  --c-warn-soft:  #FBEBCF;
  --c-ink:        #1E1A17;  /* body text */
  --c-ink-soft:   #5C534B;  /* secondary text */

  --radius-s: 10px; --radius-m: 16px; --radius-l: 24px;
  --shadow-card: 0 1px 2px rgba(30,26,23,.06), 0 6px 20px rgba(30,26,23,.07);
  --space: 8px;             /* use multiples: 8 16 24 32 48 64 */

  --font-as: "Noto Sans Bengali", system-ui, sans-serif;
  --font-latin: "Atkinson Hyperlegible", system-ui, sans-serif;
}
```

Rules:
- Text is always `--c-ink` or `--c-ink-soft` on light, or white on `--c-primary`, `--c-positive`, `--c-info`. Never gold text. Never red text for errors in the patient area.
- Red is the brand colour here, not a danger colour. Alerts use `--c-warn`.
- No gradients, no glassmorphism, no neon, no drop shadows on text.

### 6.2 Type

`font-family: var(--font-latin), var(--font-as)` on `body`, so Latin uses Atkinson and Assamese falls through to Noto Sans Bengali. Set `lang="as"` on Assamese text nodes.

| Use | Patient area | Other areas |
|---|---|---|
| Screen title | 40px / 700 | 28px / 700 |
| Instruction, big label | 32px / 600 | 20px / 600 |
| Body | 24px / 400 | 16px / 400 |
| Small, captions | 20px / 400 | 13px / 400 |

Line height 1.35 for Assamese (the script needs the room). No all-caps. No italics.

### 6.3 Core components (`app/src/design/`)

Build each once, show each on `/dev/components`.

| Component | Spec |
|---|---|
| `Button` | Variants `primary` (red, white text), `secondary` (white, 2px ink border), `quiet` (text only). Sizes `xl` (patient: min 96px high, min 240px wide, 28px text, icon 36px), `md` (48px high). Radius `--radius-m`. Pressed state: scale .98 and darker. Always has an icon slot. Focus ring 3px `--c-info`. |
| `Card` | White, 1px `--c-line`, `--radius-l`, `--shadow-card`, padding 24. |
| `GamosaBorder` | Decorative strip, section 6.5. Props: `position="top"/"bottom"`. |
| `SpeakButton` | Round 96px button with a speaker icon. Replays the current instruction. Pulses gently while speaking. Present on every patient screen, top-left. |
| `Chip` | Small rounded label. Variants: `simulated` (grey outline, text "SIMULATED"), `uncalibrated`, `offline`, `positive`, `warn`, `info`. |
| `ProgressDots` | Row of 6 dots for the six games. Done = filled green, current = red ring, upcoming = hollow. No numbers, no percentages. |
| `BigChoice` | A selectable tile for patient answers: picture or icon on top, label below, min 220x220, 3px ink border at rest. Selected: 6px red border, a tick badge, and scale 1.04 (three cues, never colour alone). |
| `Stat` | Label, big value, small delta. For guardian, ASHA, clinic. |
| `EmptyState`, `Dialog`, `Tabs`, `Toggle`, `StepHeader` | Standard, in the same tokens. |
| `RoleShell` | Page frame for guardian / ASHA / clinic: header with role name, pack name, language toggle; content max-width 1120. |
| `PatientShell` | Page frame for the patient: full-bleed cotton background, `GamosaBorder` top; top bar with `SpeakButton` (96px) top-left, `ProgressDots` centre, Home (96px) top-right; content; bottom bar with the helper strip at the left and the main action button at the right. Exact zones in `04_ELDERLY_UI_GUIDELINES.md` rule L3. No scrolling. |
| `HelperStrip` | Small outlined group at bottom-left for the family member (64px buttons, 18px text), per rules H1 to H5. Marked `data-helper-strip`. |

### 6.4 Pictures

```tsx
<PackImage id="xorai" size="tile" showLabel showRoman={false} />
```

- Looks up `id` in the pack. If the id is not in the manifest, render a red dashed box with the text `MISSING: <id>` (visible in dev and in screenshots, so mistakes are caught).
- `size`: `tile` (square 1:1), `card` (4:3), `hero` (16:9), `thumb` (96px square). Always `object-fit: cover`, `--radius-m`, 1px `--c-line` border.
- `focus` prop (`"center" | "top" | "bottom" | "left" | "right"`) sets `object-position`. Use the per-asset focus given in `02_ASSAM_PACK.md` section 4 so the subject is not cropped out.
- `showLabel` renders the label under the picture in the current language. In Assamese mode, `showRoman` adds the romanised word in small grey text (for family members who read Latin script).
- `alt` is always `label_en`.
- `loading="lazy"` outside the patient area; eager inside games.
- Never stretch, never tint, never overlay text on a photograph (hero banners use a solid strip below the photo for text).

`IconTile`: same outer shape as `PackImage size="tile"`, `--c-accent-soft` background, a 96px `lucide-react` icon in `--c-ink`, label below. Use it only for things that have no photograph in the manifest.

Photo credits: a "Photo credits" link in the footer of `/` and `/g` opens a dialog listing every asset's author, licence and source link from the manifest. This is a licence requirement, not optional.

### 6.5 Gamosa border (exact SVG)

Use this tile, repeated horizontally. Do not redraw it.

```svg
<svg xmlns="http://www.w3.org/2000/svg" width="48" height="28" viewBox="0 0 48 28">
  <rect width="48" height="28" fill="#FBF7EF"/>
  <rect y="0" width="48" height="3" fill="#B3191F"/>
  <rect y="25" width="48" height="3" fill="#B3191F"/>
  <g fill="#B3191F">
    <path d="M24 6 L32 14 L24 22 L16 14 Z"/>
    <path d="M0 10 L4 14 L0 18 Z"/>
    <path d="M48 10 L44 14 L48 18 Z"/>
    <path d="M8.5 11.5 L11 14 L8.5 16.5 L6 14 Z"/>
    <path d="M39.5 11.5 L42 14 L39.5 16.5 L37 14 Z"/>
  </g>
  <path d="M24 10 L28 14 L24 18 L20 14 Z" fill="#FBF7EF"/>
  <circle cx="24" cy="14" r="1.6" fill="#B3191F"/>
</svg>
```

Save as `app/src/design/gamosa-tile.svg`. `GamosaBorder` is a 28px-high div with this as `background-image`, `background-repeat: repeat-x`, `background-size: 48px 28px`. It appears at the top of `PatientShell`, at the top of the role picker, and under the header of the guardian home. Nowhere else.

### 6.6 App mark

A 64px rounded square in `--c-primary` containing a white japi seen from above: one white circle (r 22), one inner circle outline (r 9, red stroke 3), and eight short red lines radiating between them. Wordmark next to it: "সোঁৱৰণী" 700 weight, with "Xoworoni" in small grey Latin below. Build as an inline SVG component `AppMark`.

### 6.7 Rules for the patient area

This is only a summary. The full, binding rules (about a hundred, each with an id, plus a checklist and an automated audit) are in `04_ELDERLY_UI_GUIDELINES.md`. Read that file before building anything under `/p`.

1. One question per screen. At most four choices.
2. Nothing scrolls. Everything fits at 1024x600.
3. Every touch target is at least 96x96 px with at least 24 px between targets.
4. No reading is required: every instruction is spoken (or speakable with `SpeakButton`) and shown as text of 32px or more.
5. No visible timers, countdowns, scores, lives or streaks. Timing is measured silently.
6. No "wrong", no red cross, no buzzer. After any answer the app says a neutral, warm phrase and moves on. Correctness is only recorded.
7. Praise effort, not results: "ধন্যবাদ" (thank you), "বৰ ভাল" (very good) after each game regardless of score.
8. A patient can stop at any time with the home button; partial sessions are saved.
9. If nothing is touched for 20 seconds, replay the instruction once. After 60 seconds, offer a rest screen.
10. Haptic tick on every accepted touch (`navigator.vibrate(15)` where supported).
11. Animations are slow and short (200 to 300 ms, ease-out). Nothing flashes. Respect `prefers-reduced-motion`.
12. Nothing on screen changes without a touch, except demonstrations inside a game. No auto-advance.
13. No dialogs, pop-ups, keyboards, forms or permission prompts in the patient area.
14. No gesture other than a tap is ever required. Slow presses and shaky presses count as taps.

### 6.8 Language and audio

- `i18n/t(key)` returns the string for the current language from the pack. Languages: `as` (default in the patient area) and `en`.
- `speak(key)`: plays `app/public/packs/assam/audio/<key>.mp3` if the file exists. Otherwise, if `speechSynthesis` has a voice for `as-IN`, use it; else `bn-IN`; else stay silent. Text is always on screen. When the fallback voice is not Assamese, `/dev/console` shows a `SIMULATED` chip next to "Voice".
- Never block the UI on audio.

---

## 7. Screens

For each screen: purpose, layout, content, behaviour. Content strings are keys from `02_ASSAM_PACK.md` section 3.

### 7.1 `/` Role picker

Purpose: the demo landing page. A judge chooses whose device to look at.

Layout: `GamosaBorder` top. `AppMark` and wordmark centred, one line under it: `app.tagline`. A full-width `hero` photo strip: `PackImage id="tea_garden" size="hero"` at 320px high with a solid cotton strip under it holding the tagline. Then four large cards in a row (2x2 under 1024px):

| Card | Icon (lucide) | Title key | Sub key | Goes to |
|---|---|---|---|---|
| Patient | `Tablet` | `role.patient` | `role.patient.sub` | `/p` |
| Family | `HeartHandshake` | `role.guardian` | `role.guardian.sub` | `/g` (or `/g/onboarding` if no consent yet) |
| ASHA worker | `Footprints` | `role.asha` | `role.asha.sub` | `/a` |
| Clinic | `Stethoscope` | `role.clinic` | `role.clinic.sub` | `/c` |

Footer: "Photo credits", "Demo console", and the line `app.disclaimer`.

### 7.2 `/p` Patient home

Layout (`PatientShell`): left 55%: greeting `p.greeting` with the patient's first name ("নমস্কাৰ, জয়মতী"), the part of the day in words (morning, afternoon, evening; no digits, no clock), and one `xl` primary button `p.start` with a play icon. Right 45%: a large rounded `PackImage` chosen by time of day (morning `tea_cup`, midday `paddy_gold`, evening `brahmaputra`), with its label. Bottom row: two `xl` secondary buttons, `p.album` (icon `Images`) and `p.family` (icon `Phone`, opens a full screen, not a dialog, showing the guardian's name and a big "call" picture; no real call).

The first time the patient area is opened, show the three-step teaching screens (rule N5) before the home screen.

On arrival, speak `p.greeting.audio`.

If today's session is already done, the primary button becomes `p.done.today` with a tick and is disabled; the album button becomes primary.

### 7.3 `/p/session` Session and game frame

The session runs seven steps in this fixed order (the RUDAS order):

1. Memory, learn (game 1 part A)
2. Body (game 2)
3. Praxis (game 3)
4. Drawing (game 4)
5. Judgment (game 5)
6. Memory, recall (game 1 part B)
7. Language (game 6)

`GameFrame` wraps every step: `PatientShell` plus `ProgressDots` centred at the top (six dots; steps 1 and 6 share the first dot), an intro panel, the game body, and an outro panel.

- Intro panel: game picture, game title, one-sentence instruction, auto-spoken; one `xl` button `common.ready`.
- Outro panel: a warm phrase, a small muga-gold `kopou` flower badge added to a row of earned flowers, one `xl` button `common.next`. It waits for the touch; there is no auto-advance.
- Home pressed during a game opens the full-screen "keep playing / stop for today" choice (rule F5). Sixty seconds of no touch opens the rest screen (rule M4).
- Between steps there is no score.

Each game is specified in section 8.

### 7.4 `/p/done`

Large `PackImage id="bihu_dance" size="hero"`, `p.finished.title`, the row of six flower badges, `p.finished.body`, one `xl` button to `/p/album`, one to `/p`. Speak `p.finished.audio`. In the background, a session record is written and a sync bundle is queued (Phase C).

### 7.5 `/p/album` Memory album (reminiscence)

Purpose: calm, failure-free looking at familiar things. This is the "memory assistance" half of the problem statement.

Layout: a horizontal row of album covers (from the pack: "ঘৰ-গাঁও" home and village, "বিহু" Bihu, "খোৱা-বোৱা" food, "ঠাই" places, plus "মোৰ পৰিয়াল" my family if the guardian added photos). Tapping a cover opens a full-screen viewer: one large photo (`card` size, as big as fits), its label spoken and shown, left/right `xl` arrow buttons, and one gentle prompt under the picture from the album's prompt list (for example `album.prompt.remember`: "এইটো দেখি কি মনত পৰে?"). No questions with right answers. A mic button lets the patient talk; in Phase B the recording feeds the acoustic engine (with consent), in Phase A it only animates.

### 7.6 `/g/onboarding` Guardian onboarding and consent

Five steps with `StepHeader` (step n of 5), back and continue buttons. Plain language, in Assamese and English. Nothing is collected before step 5 is confirmed.

1. **Who you are.** Name, relationship (dropdown: son, daughter, daughter-in-law, son-in-law, spouse, grandchild, sibling, other relative, appointed guardian), mobile number. A short explainer card `consent.why`: the patient may not be able to give informed consent, so the law lets a guardian or nominated representative consent on their behalf (DPDP Act 2023 s.9; Mental Healthcare Act 2017 nominated representative).
2. **The person you care for.** Name, year of birth, sex, village, district (dropdown of Assam districts), years of schooling (0, 1 to 6, 7 or more: this sets the screening cut-off), preferred language, hearing and sight notes (toggles). ABHA: a button "Create ABHA number" that generates a mock number in the format `NN-NNNN-NNNN-NNNN` with a `SIMULATED` chip, or a field to type an existing one.
3. **What the app does.** Four illustrated rows (icon, one sentence each): plays short daily games; listens to the voice during one game to measure pitch and pauses, not words; can use the camera to see arm movements, on the device only, nothing saved; sends an encrypted summary to the health centre through the ASHA worker. Each row has a `SpeakButton`.
4. **Your choices.** Toggles, each with one line of explanation:

   | Key | Default | Can be turned off? |
   |---|---|---|
   | `consent.games` Game results stored on this tablet | on | No (required to use the app) |
   | `consent.voice` Voice measurements (numbers only, no recordings kept) | on | Yes |
   | `consent.camera` Camera movement check (nothing stored) | on | Yes: falls back to tapping |
   | `consent.share` Share summary with the health centre | on | Yes |
   | `consent.research` Use anonymised data for research | **off** | Yes |

   A note: "No Aadhaar number is collected."
5. **Confirm.** Summary of the choices, a signature pad (canvas, draw with finger) or a "type your name" fallback, a mock OTP field (any 6 digits, `SIMULATED` chip), and the button `consent.confirm`. On confirm: write the first consent ledger entry (Phase C makes it hash-chained; Phase A stores a plain record), then go to `/g`.

### 7.7 `/g` Guardian home

`RoleShell`. Under the header, a `GamosaBorder`. Content in a two-column grid:

- **This week** card: seven day circles (done = green tick, missed = hollow, today = red ring), and one plain sentence chosen by rules: e.g. `g.week.good` "Joymoti played on 5 of the last 7 days." No scores, no graphs of ability: the plan says families should not be asked to interpret clinical data.
- **How she is doing** card: one of three plain states with an icon: `g.state.steady` (green), `g.state.watch` (amber: "A little slower than usual this week. We will keep watching."), `g.state.referred` (blue: "We have asked the health centre to take a look. The ASHA worker will visit."). Driven by the triage engine (seeded in Phase A).
- **Care lessons** card: the next unread lesson with its picture and a button to `/g/learn`.
- **Family album** card: count of photos, button to `/g/album`.
- **Consent** card: one line summary and a link to `/g/consent`.
- **Make it easier** card: the seven per-patient settings S1 to S7 from `04_ELDERLY_UI_GUIDELINES.md` section 12 (larger text, larger pictures, high contrast, slower speech, louder and vibrate, left-handed, no camera / no microphone), each a toggle with a one-line explanation and a Speak button.

### 7.8 `/g/album`

Grid of family photos (stored locally as blobs in Dexie). "Add photo" opens the file picker / camera; each photo gets a name ("who is this?") and a relationship. These appear in the patient's "My family" album. Seed with zero photos and an `EmptyState` that explains why familiar faces help. Do not seed fake family portraits.

### 7.9 `/g/learn` and `/g/learn/:id` Care lessons (CBR)

List: eight lesson cards from `02_ASSAM_PACK.md` section 8, each with a picture (pack image or `IconTile`), title, "2 min". Read lessons show a tick.

Lesson page: a title, 3 to 5 steps, each step a card with a large number, one short sentence, an icon or picture, and a `SpeakButton`. A final "Try this today" card. A "Mark as done" button.

### 7.10 `/g/consent`

The five toggles from onboarding (live-editable; turning one off writes a new ledger entry). "Withdraw all consent and delete data on this tablet" (with a confirm dialog; really clears the Dexie tables for that patient). Below: the **consent ledger** as a table (time, action, what changed, by whom, entry hash shortened to 10 characters) and a "Verify ledger" button (Phase C: recomputes the hash chain and shows a green "intact" or red "broken" result).

### 7.11 `/a` ASHA alerts

`RoleShell`, phone-first (design at 390px wide, centred column max 520px on larger screens). Header: "নমস্কাৰ, মিনতি" and a line `a.sub`: "Only people who need you today are shown."

- A count strip: `3 need attention`, `47 are fine` (the second number is deliberately not a link: there is no list of healthy patients to browse).
- Alert cards, most urgent first. Each: patient name, village, age; one plain reason line (from the triage rule); a coloured bar (amber = visit this week, blue = information); time since raised; buttons `a.visit` (opens detail) and `a.done` (mark visited: asks one question, "What did you find?" with three big choices: fine at home, referred to PHC, could not meet).
- A large sticky button at the bottom: `a.sync` to `/a/sync`, with a badge of bundles being carried.
- `EmptyState` when no alerts: a `PackImage id="tea_cup"` and "No one needs a visit today."

Detail `/a/patient/:id`: who, where, guardian phone, the reason in one sentence with a tiny sparkline of the last 30 days, "what to do" as three short steps from the pack, and the same two buttons. No domain scores, no theta, no jargon.

### 7.12 `/a/sync` Data-mule sync

Purpose: make delay-tolerant networking understandable in fifteen seconds.

Layout: three large columns joined by two dashed arrows: **Tablet** (icon `Tablet`, village name) to **ASHA phone** (icon `Smartphone`) to **Health centre** (icon `Building2`). Each column lists its bundles as small cards: bundle id (short), patient initials, size in kB, a lock icon, age ("3 days old"), and status chip (`stored`, `carried`, `delivered`).

Two big buttons:
- `sync.collect` "I am at the patient's home: collect": animates bundle cards sliding from Tablet to ASHA phone (400 ms each, staggered), statuses change to `carried`.
- `sync.deliver` "I am at the health centre: deliver": slides them to Health centre, status `delivered`, and the tablet column shows delivery receipts on the next collect.

A connectivity strip at the top with three toggles for the demo: "Village signal: none", "ASHA phone signal: none / 4G", "PHC: broadband". With all off, collect still works; deliver needs PHC or 4G on. A `SIMULATED` chip with the tooltip text from section 3. A small "Open a bundle" link shows the bundle envelope (source, destination, created, lifetime, payload size, SHA-256) and the payload as ciphertext (base64, truncated), with a note that only the health centre key can open it.

### 7.13 `/c` Clinic patient list

`RoleShell`, desktop. Header in `--c-info`. A table: name, age, village, ABHA (masked), last session, RUDAS-style score with flag chip, 30-day trend arrow, alert chip. Sort by alert first. A filter for "flagged only". Chip `UNCALIBRATED` near the page title with a tooltip explaining that item parameters are placeholders.

### 7.14 `/c/patient/:id` Patient record

Header: name, age, sex, village, district, ABHA (masked), schooling band, guardian name and consent status chip. Tabs:

1. **Overview.** Left: latest score out of 30 as a large number with the cut-off for this schooling band and a flag chip (`below cut-off` in amber or `above cut-off` in green), and the fixed sentence `c.disclaimer` ("Screening aid. Not a diagnosis."). Right: a radar or six horizontal bars for the six domains (score / max: Memory 8, Body 5, Praxis 2, Drawing 3, Judgment 4, Language 8). Below: a line chart of overall ability (theta) over 90 days with a shaded band of plus/minus one standard error and a dashed baseline; triage events are marked as dots on the line.
2. **Domains.** Six small multiples: per-domain theta over time, with median response time as a second faint line. A table under each: last five sessions (date, items given, correct, median response time).
3. **Voice.** Four small line charts over time: pitch variability (F0 standard deviation, in semitones), jitter (%), shimmer (%), mean pause (s). Each with the patient's own baseline band. A note that these are language-independent and that no speech was transcribed or stored.
4. **Record.** "FHIR R4 bundle" with a pretty-printed, collapsible JSON viewer and a "Download .json" button. A "Consent" panel showing what the guardian allowed. A "Notes" text area saved locally.

### 7.15 `/dev/assets` Asset review gallery

A grid of every asset in the manifest, grouped by category. Each cell: the picture at `tile` size, `id`, Assamese label, romanised, English label, the `must_show` sentence, licence, a link to the source page, and the pixel size of the downloaded file. A filter by category and by `uses`. A red badge on any asset whose file is missing or under 20 kB. This page is how the human checks pictures.

### 7.16 `/dev/components`

Every component from section 6.3 in every variant, on the cotton background, with the gamosa border at the top. Include a type specimen in both scripts and the full colour palette with names and hex values.

### 7.17 `/dev/console` Demo console

For the presenter:
- Reset all data. Seed demo data (5 patients, 90 days).
- Choose "current patient" for the patient area.
- Time travel: "advance one day" (so a new session is available).
- Network toggles (same three as the sync screen).
- Voice status: which voice `speak()` is using.
- Engine switches (Phase B): camera on/off, microphone on/off.
- A "What is simulated" panel listing section 3.

---

## 8. The six games

Each game: a folder under `app/src/games/<name>/` exporting `{ meta, Intro, Play, score(result) }`. Each `Play` receives `{ item, onDone(result) }` where `result` includes `correct` (0 to 1), `responseTimeMs`, and raw data. In Phase A the item is chosen at random from the right difficulty band; in Phase B the adaptive engine chooses it.

Assamese names and instructions are in `02_ASSAM_PACK.md` section 3.

### Game 1. Memory: "বজাৰৰ টোপোলা" (the market bundle). RUDAS: memory, 8 points.

Part A, learn: "We are going to the market. Remember these four things." Four `BigChoice`-sized `PackImage` tiles appear one at a time (2.5 s each, name spoken), then all four together. The patient taps each tile once to hear it again (this is the "repeat the list" step; require all four tapped). Repeat the showing up to three times if the patient asks with the "again" button. Item sets are in `02_ASSAM_PACK.md` section 5.

Part B, recall (after games 2 to 5): "We are at the market. What did we need to buy?" A 4x2 grid of eight tiles: the four targets and four distractors from the same category. The patient taps the ones they remember, then `common.done`. Selected tiles get the red border and tick; tapping again unselects. No feedback on correctness.

Scoring: 2 points for each target selected. Subtract nothing for distractors in the RUDAS-style score, but record false selections and pass them to the adaptive engine (a patient who taps everything gets low `correct`). `correct = (targets hit - false selections) / 4`, floor 0.

Difficulty bands: easy = distractors from a different category; medium = same category; hard = same category and visually similar, six-item list with twelve tiles (not used for the 30-point score).

### Game 2. Body: "দেহৰ খেল" (the body game). RUDAS: visuospatial orientation, 5 points.

Eight possible commands, stop at five correct or after all eight:

| # | Command key | How it is checked |
|---|---|---|
| 1 | `body.cmd.rightFoot` show your right foot | Camera (Phase B) or caregiver tap |
| 2 | `body.cmd.leftHand` show your left hand | Camera or caregiver tap |
| 3 | `body.cmd.rightHandLeftShoulder` | Camera or caregiver tap |
| 4 | `body.cmd.leftHandRightEar` | Camera or caregiver tap |
| 5 | `body.cmd.figLeftKnee` touch this person's left knee | Tap on the on-screen figure |
| 6 | `body.cmd.figRightElbow` touch this person's right elbow | Tap on the figure |
| 7 | `body.cmd.figLeftEye` touch this person's left eye | Tap on the figure |
| 8 | `body.cmd.figLeftFoot` touch this person's left foot | Tap on the figure |

Commands 5 to 8 use the figure below, who faces the player, so the figure's left is on the player's right. This is exactly the mental rotation the RUDAS item tests. Commands 1 to 4 in Phase A show the instruction with an illustration, and the helper strip holds two buttons for the family member: `body.did` (did it correctly) and `body.didnot`; in Phase B the camera decides when consent allows and the helper buttons remain as fallback.

Figure (use exactly; save as a React component `BodyFigure`). Hit areas are invisible circles of radius 34 at the listed centres; a tap inside one records that part.

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 520" width="300" height="520">
  <g stroke="#1E1A17" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <!-- legs -->
    <rect x="108" y="250" width="38" height="225" rx="16" fill="#F3EDE0"/>
    <rect x="154" y="250" width="38" height="225" rx="16" fill="#F3EDE0"/>
    <!-- feet -->
    <ellipse cx="122" cy="488" rx="26" ry="13" fill="#C9A37C"/>
    <ellipse cx="178" cy="488" rx="26" ry="13" fill="#C9A37C"/>
    <!-- arms -->
    <path d="M104 120 L80 195 L66 262" fill="none" stroke-width="26" stroke="#1E1A17"/>
    <path d="M104 120 L80 195 L66 262" fill="none" stroke-width="20" stroke="#FBF7EF"/>
    <path d="M196 120 L220 195 L234 262" fill="none" stroke-width="26" stroke="#1E1A17"/>
    <path d="M196 120 L220 195 L234 262" fill="none" stroke-width="20" stroke="#FBF7EF"/>
    <!-- hands -->
    <circle cx="64" cy="272" r="15" fill="#C9A37C"/>
    <circle cx="236" cy="272" r="15" fill="#C9A37C"/>
    <!-- torso (white kurta) -->
    <rect x="100" y="104" width="100" height="160" rx="22" fill="#FBF7EF"/>
    <!-- gamosa over the shoulders -->
    <path d="M112 106 L124 210 L140 210 L134 106 Z" fill="#FFFFFF"/>
    <path d="M188 106 L176 210 L160 210 L166 106 Z" fill="#FFFFFF"/>
    <rect x="124" y="196" width="16" height="12" fill="#B3191F" stroke="none"/>
    <rect x="160" y="196" width="16" height="12" fill="#B3191F" stroke="none"/>
    <!-- neck and head -->
    <rect x="138" y="88" width="24" height="22" fill="#C9A37C"/>
    <circle cx="150" cy="58" r="38" fill="#C9A37C"/>
    <!-- ears -->
    <ellipse cx="111" cy="60" rx="7" ry="11" fill="#C9A37C"/>
    <ellipse cx="189" cy="60" rx="7" ry="11" fill="#C9A37C"/>
    <!-- hair -->
    <path d="M114 48 Q150 4 186 48 Q150 30 114 48 Z" fill="#8E8A86"/>
  </g>
  <!-- face: shows the figure is facing the player -->
  <circle cx="136" cy="56" r="4.5" fill="#1E1A17"/>
  <circle cx="164" cy="56" r="4.5" fill="#1E1A17"/>
  <path d="M138 74 Q150 84 162 74" fill="none" stroke="#1E1A17" stroke-width="3" stroke-linecap="round"/>
</svg>
```

Hit centres (x, y) in the same viewBox. "Right" and "left" are the **figure's own** right and left; the figure's right side is at small x.

| Part | Figure's right | Figure's left |
|---|---|---|
| eye | 136, 56 (r 14) | 164, 56 (r 14) |
| ear | 111, 60 (r 16) | 189, 60 (r 16) |
| shoulder | 104, 120 | 196, 120 |
| elbow | 80, 195 | 220, 195 |
| hand | 64, 272 | 236, 272 |
| knee | 127, 365 | 173, 365 |
| foot | 122, 488 | 178, 488 |

Render the figure about 440px tall, centred, with the instruction above. On any tap, show a soft gold ring where the tap landed for 600 ms (acknowledgement only, same for right and wrong), then go on.

Scoring: 1 point per correct command, maximum 5.

### Game 3. Praxis: "ঢোলৰ তাল" (the drum beat). RUDAS: praxis, 2 points.

Two large round drum pads, left and right, each 300px, drawn as a drum head: cream circle, dark centre patch, red rim. Picture strip above: `PackImage id="dhol_pepa" size="card"`.

Demonstration: the pads light alternately (left, right, left, right) at 100 beats per minute for 6 beats with a soft drum sound (short synthesised thump with Web Audio; no audio file needed). Then "now you": the patient taps alternately for 10 seconds. The demo rhythm keeps pulsing faintly as a guide for the first 3 seconds, then stops.

Record every tap: pad, timestamp. Compute:
- `alternation` = share of consecutive tap pairs that are on different pads
- `cv` = standard deviation / mean of the intervals between taps
- `taps` = count

Score: 2 if `alternation >= 0.9` and `cv <= 0.25` and `taps >= 10`. 1 if `alternation >= 0.6` and `taps >= 6`. Else 0. `correct` = score / 2.

Note for honesty: RUDAS praxis is fist-palm alternation of both hands. This is a touchscreen proxy for the same alternating bilateral sequence. Say so in the clinic tooltip.

### Game 4. Drawing: "তাঁতৰ নক্সা" (the loom pattern). RUDAS: visuoconstruction, 3 points.

Left half: the target pattern drawn on a 4x4 grid of dots. Right half: an empty 4x4 dot grid (dots 28px, spacing 110px, hit radius 48px). Lines are drawn in either of two ways, both always active: **touch one dot, then touch another** (the default, shown in the intro; the first dot keeps a thick ring until the second is touched), or drag from dot to dot. Dragging is never required. Each line snaps between the two dots. A labelled 96px undo button (icon `Undo2` plus word) removes the last line; `common.done` finishes. Header strip: `PackImage id="taat_xaal" size="thumb"` next to the title.

Record: every line (from, to, start time, end time), pauses longer than 1.5 s between lines (micro-hesitations), total time.

Target for the scored item is the cube, dots addressed as (column, row) from top-left (0,0):
- Front square: (0,1)-(2,1), (2,1)-(2,3), (2,3)-(0,3), (0,3)-(0,1)
- Back square: (1,0)-(3,0), (3,0)-(3,2), (3,2)-(1,2), (1,2)-(1,0)
- Connectors: (0,1)-(1,0), (2,1)-(3,0), (2,3)-(3,2), (0,3)-(1,2)

External lines (the outline, 6): (0,1)-(1,0), (1,0)-(3,0), (3,0)-(3,2), (3,2)-(2,3), (2,3)-(0,3), (0,3)-(0,1).
Internal lines (6): (0,1)-(2,1), (2,1)-(2,3), (2,1)-(3,0), (1,0)-(1,2), (1,2)-(3,2), (1,2)-(0,3).

Score (lines are undirected; extra lines are allowed):
1. 1 point if the drawing contains a complete four-sided square (front or back).
2. 1 point if all six internal lines are present.
3. 1 point if all six external lines are present.

Easier and harder patterns for adaptive play (not part of the 30): a square; a square with one diagonal; a house (square plus roof); a gamosa diamond (four lines) inside a square; the cube; the cube plus a second offset square.

### Game 5. Judgment: "সাৱধান" (take care). RUDAS: judgment, 4 points.

Top: a `hero` photograph of the situation. Below: the question (spoken), then four `BigChoice` tiles, each an `IconTile`-style icon with a short label. The first touch selects the tile and speaks its label; a second touch unselects it. Choices become active only after the question has been spoken once. The patient may choose more than one, then `common.done`. If only one safe action was chosen, ask once `judg.anythingElse` ("আৰু কিবা কৰিবনে?") and let them add.

The scored scenario is the road crossing (`02_ASSAM_PACK.md` section 6, scenario J1), which mirrors the RUDAS question. Scoring, same as RUDAS:
- Chose "look for vehicles both ways": 2 points unprompted, 1 if only after the prompt.
- Chose any additional safety action: 2 points unprompted, 1 if only after the prompt.
- Choosing an unsafe option does not subtract points but is recorded, and sets `correct` to at most 0.5.

The other scenarios (J2 to J8: elephants, bamboo bridge, flood water, hearth, lantern, level crossing, pond water) are used for adaptive practice and in non-scored sessions.

### Game 6. Language: "জন্তুৰ নাম" (animal names). RUDAS: language, 8 points.

Screen: a row of three animal photos as cues that fade out after 3 seconds (`rhino`, `cow`, `duck`), then a large calm microphone circle in the centre with a live ring that grows with voice level. Instruction: "Say the names of as many animals as you can." It runs for 60 seconds with no clock or progress cue visible to the patient; a small progress ring sits inside the helper strip so the family member can see how long is left. Stop early when 8 names are counted. The cue photos stay until the person starts speaking.

Counting without transcription:
- Phase A: no microphone. A helper counter in the helper strip ("+1" button, for the family member to tap each time an animal is named) and a "simulate" mode from the demo console that animates the ring and counts on its own.
- Phase B: voice-activity detection splits the recording into speech bursts. Each burst longer than 250 ms and separated by at least 200 ms of silence counts as one candidate word. The helper counter stays and overrides if used.

Score: number of names, maximum 8. `correct` = score / 8.

The same recording feeds the acoustic engine (section 9.3) if `consent.voice` is on. Audio is analysed and discarded; only numbers are stored.

---

## 9. Engines (Phase B)

All engines are pure TypeScript in `app/src/engine/`, with unit tests. No UI imports.

### 9.1 Adaptive testing (3PL IRT)

Probability that a person with ability `theta` answers item `i` correctly:

```text
P_i(theta) = c_i + (1 - c_i) / (1 + exp(-a_i * (theta - b_i)))
```

`a` discrimination, `b` difficulty, `c` pseudo-guessing (set from the number of options: 4 tiles gives c = 0.25; open tasks c = 0.05).

One ability per domain (six), each estimated separately; overall ability is the mean of the six. This is the simple form of multidimensional IRT (independent dimensions). Say "six-domain IRT" in the UI, not "MIRT", and keep the `UNCALIBRATED` chip.

Estimation: expected a posteriori (EAP) on a grid.
- Grid: theta from -4 to 4 in steps of 0.1. Prior: standard normal, or the previous session's posterior widened to SD at least 0.5.
- Likelihood for response `u` in [0, 1] (fractional credit allowed): `P^u * (1 - P)^(1 - u)`.
- Posterior mean is the estimate; posterior SD is the standard error.

Time weighting (the plan's time-weighted difficulty idea, simplified): keep each person's median response time per domain over their first 10 sessions as a baseline. For a correct response with time `t`: if `t <= 1.5 * baseline` credit is 1; if `t >= 3 * baseline` credit is 0.5; linear in between. Incorrect stays 0. So slowing down lowers ability even when answers stay correct, which Elo would miss.

Item selection: among unused items in the domain, pick the one with the highest Fisher information at the current estimate:

```text
I_i(theta) = a_i^2 * ((P - c)^2 / (1 - c)^2) * ((1 - P) / P)
```

To avoid frustration, never pick an item whose `P(theta)` is below 0.5 (so the patient succeeds more often than not). Stop a domain after 3 items in a normal session.

Item bank: `app/src/engine/irt/bank.ts`. Each game difficulty band maps to parameters: easy `b = -1.5, a = 1.0`; medium `b = 0, a = 1.2`; hard `b = 1.5, a = 1.4`. Mark the file header `PLACEHOLDER PARAMETERS - NOT CALIBRATED`.

The scored RUDAS-style items (one fixed item per domain) are always given first in the weekly "check" session; daily sessions are adaptive practice.

Tests: estimate rises after correct answers and falls after incorrect ones; standard error shrinks with more items; slow-but-correct lowers the estimate relative to fast-and-correct; selection picks medium items at theta 0.

### 9.2 Score and cut-off

Total = sum of the six domain scores, out of 30. Cut-off by schooling band, configurable in one place (`engine/rudas/cutoffs.ts`):

| Schooling | Flag when score is at or below |
|---|---|
| 0 to 6 years | 24 (the submitted plan uses 25/30 as the threshold for this band) |
| 7 years or more | 22 (the original validation used 23 as the cut point) |

Every place a score is shown also shows `c.disclaimer`. Thresholds need sign-off from a clinician before any real use; keep a comment saying so.

### 9.3 Acoustic biomarkers

Input: mono microphone stream, 16 kHz or the device rate, processed in 40 ms frames with 10 ms hop. Output per recording (numbers only):

| Feature | How |
|---|---|
| Voiced frames | Energy above an adaptive noise floor and autocorrelation peak above 0.45 |
| F0 per voiced frame | Autocorrelation pitch tracking, search 70 to 400 Hz, parabolic interpolation of the peak |
| F0 variability | Standard deviation of F0 in semitones relative to the speaker's median |
| Jitter (local, %) | Mean absolute difference between consecutive pitch periods / mean period, within voiced runs |
| Shimmer (local, %) | Mean absolute difference between consecutive frame peak amplitudes / mean amplitude, within voiced runs |
| HNR (approx, dB) | `10 * log10(r / (1 - r))` where `r` is the normalised autocorrelation peak, averaged over voiced frames |
| Pauses | Silences longer than 250 ms: count, mean duration, total |
| Articulation rate | Speech bursts per second of speaking time |

Store per session; show trends against the person's own baseline (first 14 days). Never store or upload audio. Tests: a synthetic 150 Hz tone gives F0 of 150 plus or minus 2 Hz and jitter near 0; a tone with random period perturbation gives higher jitter; silence gives no voiced frames.

### 9.4 Pose

`@mediapipe/tasks-vision` PoseLandmarker (lite model), front camera, running only while a camera command is on screen. Rules, with landmarks mirrored correctly (the image is mirrored for display but left/right are the person's own):
- "Right hand on left shoulder": right wrist within 0.6 shoulder-widths of the left shoulder for 500 ms.
- "Left hand on right ear": left wrist within 0.6 shoulder-widths of the right ear for 500 ms.
- "Show right foot" / "show left hand": that ankle or wrist raised relative to its resting position, or moved by more than 0.5 shoulder-widths, while the other side stays still.

Show the camera preview small (240px) with a skeleton overlay so the helper sees it working. If the camera is denied, missing, or `consent.camera` is off, use the helper buttons. Frames are never stored.

### 9.5 Triage

Runs after each session and on the clinic side over synced data. Rules (all thresholds in one config file):

| Rule | Condition | Goes to | Text shown |
|---|---|---|---|
| Sustained decline | Mean overall theta over the last 30 days is at least 1.0 SD below the person's baseline (first 14 days), where SD is the larger of the baseline SD and 0.3, with at least 8 sessions in the window | ASHA (amber) and clinic | "Thinking scores have fallen steadily over a month." |
| Sudden voice change | Jitter or shimmer more than 2.5 baseline SDs above baseline in at least 2 of the last 3 sessions | ASHA (amber, urgent) and clinic | "Voice has changed suddenly. Please visit soon." |
| Below cut-off | Latest weekly check score at or below the cut-off, twice in a row | Clinic; ASHA (blue) | "Screening score low twice. Clinic review suggested." |
| Not playing | No session for 5 days | Family only | "No games for 5 days." |

ASHA never receives the "not playing" rule. That is the point of exception-based triage.

---

## 10. Data, consent, sync, FHIR (Phase C)

### 10.1 Local database (Dexie)

Tables: `patients`, `guardians`, `sessions` (one per session: date, per-game results, raw timings), `abilities` (per domain per session: theta, se), `acoustics`, `alerts`, `consents` (ledger), `bundles` (with a `holder` field: `tablet`, `asha`, `clinic`), `familyPhotos`, `lessonsRead`, `settings`.

### 10.2 Seed data

Five fictional patients (names are invented; any match to a real person is coincidence):

| Name | Age | Village, district | Schooling | Story in the data |
|---|---|---|---|---|
| Joymoti Bora (জয়মতী বৰা) | 72 | Kamalabari, Majuli | 0 to 6 | Steady. The default "current patient". |
| Dhiren Kalita (ধীৰেন কলিতা) | 78 | Sarthebari, Bajali | 7+ | Slow decline over 60 days: triggers "sustained decline". |
| Rupali Pegu (ৰূপালী পেগু) | 69 | Jonai, Dhemaji | 0 to 6 | Stable scores, sudden jitter and shimmer rise in the last 3 sessions: triggers "sudden voice change". |
| Abdul Rahman (আব্দুল ৰহমান) | 74 | Kalgachia, Barpeta | 0 to 6 | Played well, then nothing for 6 days: family alert only. |
| Bina Tanti (বীণা তাঁতী) | 70 | Chabua tea estate, Dibrugarh | 0 to 6 | Low score twice: "below cut-off". |

Guardian for Joymoti: Pallabi Bora, daughter-in-law. ASHA: Minoti Das. Clinic: "Kamalabari health centre (demo)". The seed script generates 90 days of sessions with realistic noise so charts look real, deterministically from a fixed random seed.

### 10.3 Consent ledger

Each entry: `{ id, patientId, guardianId, at, action: "grant" | "change" | "withdraw", scopes: { games, voice, camera, share, research }, prevHash, hash }` where `hash = SHA-256(prevHash + canonical JSON of the rest)`. The engines check the latest entry before using the microphone, the camera, or creating a bundle.

### 10.4 FHIR R4

`sync/fhir.ts` builds a `Bundle` of type `collection`:
- `Patient` (name, birth year, gender, address district and state, identifier with system `https://healthid.ndhm.gov.in` and the mock ABHA number)
- `Observation` per domain score (category `survey`; code text "RUDAS-style digital proxy: <domain>"; `valueInteger`; no invented LOINC codes: use `code.text` and a local `system` of `https://xoworoni.example/CodeSystem/rudas-proxy`)
- `Observation` for total score, for per-domain theta with standard error (as `component`s), and for each acoustic feature with UCUM units where they exist (`Hz`, `%`, `s`, `dB`)
- `DiagnosticReport` tying them together, `conclusion` = the flag sentence, plus the disclaimer
- `Consent` (status `active`, scope and provisions from the ledger)

Validate the shape with a small unit test (resource types, required fields, references resolve).

### 10.5 Bundles and simulated DTN

`sync/bundle.ts`: `{ id, source: "dtn://tablet/<patientId>", destination: "dtn://clinic/kamalabari", createdAt, lifetimeDays: 30, payloadCipher (AES-256-GCM of the gzipped FHIR JSON), iv, sha256, sizeBytes, holder, hops: [{ holder, at }] }`.

Key: a demo clinic key generated on first run and stored in the `settings` table; say in the UI that a real deployment would use the clinic's public key so the ASHA phone can never read the payload.

"Collect" changes `holder` from `tablet` to `asha`; "deliver" changes it to `clinic`, decrypts, and merges into the clinic-side tables. Export/import of a bundle as a `.bundle.json` file is the one real transport and proves the data is opaque in transit.

---

## 11. Definition of done for the demo

A five-minute walkthrough must work with the network disabled:

1. Role picker. Switch language to English and back.
2. Family: complete onboarding and consent in under a minute.
3. Patient: play all six games; finish screen; open the album.
4. ASHA: three alerts, open one, go to sync, collect with no signal, deliver.
5. Clinic: open Dhiren Kalita: falling ability curve with error band, domain bars, voice trends; open the FHIR bundle.
6. Family consent page: turn off voice, show the new ledger entry, verify the ledger.
7. Demo console: show the "what is simulated" list.
