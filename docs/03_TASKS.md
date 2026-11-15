# 03. Task list

One task at a time, in order. After each: verify, screenshot, report in the format of `01_BUILD_SPEC.md` section 1.1, update `PROGRESS.md`, then **stop and wait for "next"**.

Tasks marked **GATE** need the human to look closely before anything else is built on top. At a gate, say so in the report.

Every task has the same closing steps, not repeated below:
- `npm run build --prefix app` passes with no TypeScript errors.
- `npm run test --prefix app` passes (once tests exist).
- Screenshots of the listed routes at 1280x800 are saved in `reports/<task id>/` and you have looked at them.
- No console errors on the listed routes.
- For any task that touches the patient area (`/p`, the games): `npm run audit:elderly --prefix app` passes, and the checklist in `04_ELDERLY_UI_GUIDELINES.md` section 13 is pasted into the report with every line ticked or explained. Take the patient-area screenshots at both 1280x800 and 1024x600.

---

## Phase A: everything visible

Phase A uses seeded data and simple random item choice. No microphone, no camera, no encryption yet. At the end of Phase A the full demo walkthrough is clickable.

### A0. Project setup

Do:
1. Check `node --version` is 18 or higher. Create `app/` with Vite (React + TypeScript template).
2. Install the stack from `01_BUILD_SPEC.md` section 4 (Tailwind 3.4, react-router-dom, zustand, dexie, recharts, lucide-react, vite-plugin-pwa, the two fontsource packages, vitest, playwright as dev dependencies).
3. Configure Tailwind, strict TypeScript, path alias `@/` to `app/src/`.
4. Create the folder layout from section 4.1 with empty index files.
5. Add `app/tools/shots.mjs` and the `shots` script. Add `PROGRESS.md`.
6. A single route `/` that shows the text "Xoworoni setup OK" in both fonts: one Latin line and the Assamese line `সোঁৱৰণী: মনত ৰখাৰ সংগী`.

Acceptance:
- [ ] `npm run dev --prefix app` serves the page; both lines render; the Assamese line uses Noto Sans Bengali (check computed font in the screenshot script and print it in the report).
- [ ] The characters ৰ and ৱ render correctly (not as boxes).
- [ ] `npm run shots -- A0` produces `reports/A0/home.png`.

Shots: `/`.

### A1. Pictures: download and review gallery. **GATE**

Do:
1. Run `node tools/fetch-assets.mjs`. Paste the last lines of its output into the report.
2. Build the pack loader (`src/pack/`), importing the manifest. Build `PackImage` and `IconTile` (section 6.4).
3. Build `/dev/assets` (section 7.15).
4. Go through all 90 pictures on `/dev/assets` yourself and compare each with its `must_show` text. In the report, give a table: id, matches (yes/no), note.

Do not:
- Replace, crop-edit, or add any picture.

Acceptance:
- [ ] 90 of 90 files present, none under 20 kB.
- [ ] `/dev/assets` shows all 90 grouped by category with labels in Assamese, romanised and English.
- [ ] `PackImage id="does_not_exist"` renders the red `MISSING` box (show it at the bottom of the gallery under a "self-test" heading).
- [ ] `ATTRIBUTION.md` exists next to the images.

Shots: `/dev/assets` (full page, and one per category filter).

Gate note for the human: open `/dev/assets` and check the pictures. This is the moment to reject or swap any image.

### A2. Design system and kitchen sink. **GATE**

Do:
1. `tokens.css`, Tailwind theme mapping, base styles, fonts (section 6.1, 6.2).
2. All components in section 6.3, `GamosaBorder` with the exact SVG tile (6.5), `AppMark` (6.6), `PatientShell`, `RoleShell`.
3. `/dev/components` (section 7.16).
4. Touch handling shared by all patient controls, per `04_ELDERLY_UI_GUIDELINES.md` rules T4 to T8 and T11: one `usePress` hook (fires on finger-up, tolerates a 30px slide and any press length, 600ms repeat guard, pressed state within 100ms, the "tock" sound and vibration) and a `PatientShell` that blocks browser gestures and ignores input for the first 500ms of each screen.
5. `app/tools/audit-elderly.mjs` and the `audit:elderly` script, exactly as in section 14 of that file. Add a `/dev/components/patient-sample` page (one instruction, four choice tiles, helper strip, main action) for the audit to run against until real patient screens exist.

Acceptance:
- [ ] `npm run audit:elderly` passes on the sample page at 1280x800 and 1024x600. Then prove the audit works: temporarily shrink one button to 60px and show that the audit fails with rule T1; restore it.
- [ ] Playwright test for `usePress`: a 2-second hold activates once; a press that slides 25px activates; two taps 300ms apart activate once.
- [ ] Every component in 6.3 appears on `/dev/components` in every variant.
- [ ] `Button xl` is at least 96px high; measured and stated in the report.
- [ ] The gamosa border repeats seamlessly with no gap or half-tile seam at 1280px.
- [ ] Contrast: body text on surface and white text on primary both pass 4.5:1 (state the computed ratios).
- [ ] No colour outside the token list is used (search the CSS and say so).

Shots: `/dev/components` full page; a cropped shot of the gamosa border at 2x zoom.

Gate note: the human checks the look here. Do not continue if the palette or type is questioned.

### A3. App shell, routes, language, role picker

Do:
1. All routes from section 5 as placeholder pages inside the right shell.
2. `i18n`: language store (persisted), `t()`, the strings from `02_ASSAM_PACK.md` section 3 in `strings.ts`, the language toggle.
3. `speak()` with the fallback chain in section 6.8 (no audio files yet).
4. The role picker `/` (section 7.1) with the photo-credits dialog.

Acceptance:
- [ ] Every route in section 5 loads without error.
- [ ] Toggling language switches every visible string on `/`; the choice survives a reload.
- [ ] The credits dialog lists all 90 assets with author, licence and link.
- [ ] No Assamese string is hard-coded outside `src/pack/assam/` (search for the Unicode range `ঀ-৿` under `src/features`, `src/games`, `src/design` and report zero hits).

Shots: `/` in Assamese, `/` in English, credits dialog open.

### A4. Seed data and demo console

Do:
1. Dexie schema (section 10.1) and types.
2. Seed script (section 10.2): five patients, guardian, ASHA, clinic, 90 days of sessions with per-domain scores, theta values, response times and acoustic numbers that follow each patient's story. Deterministic.
3. `/dev/console` (section 7.17) with reset, seed, current patient, advance day, and the "what is simulated" panel. Network and engine switches are present but only store their state.
4. Seed automatically on first run.

Acceptance:
- [ ] After "reset" then "seed", the database has 5 patients and about 90 sessions each (print counts in the report).
- [ ] Seeding twice gives identical data.
- [ ] Each patient's story is visible in the numbers (give a 5-row summary: first-14-day mean theta, last-30-day mean theta, last jitter values, days since last session, last two scores).

Shots: `/dev/console`.

### A5. Patient home and game frame

Do: `/p` (section 7.2), `GameFrame`, `ProgressDots`, the session runner with seven placeholder steps that each show intro, a "pretend play" button, and outro (section 7.3), `/p/done` (7.4). Also the three full screens from `04_ELDERLY_UI_GUIDELINES.md`: the first-run teaching steps (N5), the rest screen after 60 seconds idle (M4), and the "keep playing / stop for today" screen when Home is pressed mid-game (F5). Add the `?state=` debug parameter so the audit and the screenshot script can open each state directly.

Acceptance:
- [ ] The teaching screens wait for the person to actually touch the speaker, a picture and the red button before moving on.
- [ ] Nothing advances by itself anywhere in the flow (leave an outro panel open for 30 seconds and confirm it stays).
- [ ] Double-tapping Next advances one step only.
- [ ] From `/p`, "Start" runs seven steps in the fixed order and lands on `/p/done`.
- [ ] Nothing scrolls at 1280x800 or at 1024x600 (take both sizes).
- [ ] No score, timer or "wrong" appears anywhere.
- [ ] The home picture changes with time of day (show by setting the clock from the console).

Shots: `/p`, an intro panel, an outro panel, `/p/done`; `/p` at 1024x600.

### A6. Game 1: Memory (learn and recall)

Do: section 8 game 1 with the sets from `02_ASSAM_PACK.md` section 5. Result object recorded to the session.

Acceptance:
- [ ] Learn: four pictures appear one at a time, then together; all four must be touched to continue.
- [ ] Recall comes after the four middle steps and shows eight tiles in shuffled order.
- [ ] Score is 2 per target; false selections are recorded; print one example result object in the report.
- [ ] Set S1 is used for the weekly check; other sets rotate.

Shots: learn (single item), learn (all four), recall (empty), recall (three selected).

### A7. Game 5: Judgment

Do: section 8 game 5 with J1 to J8. Photo on top, question, icon tiles, multi-select, the single "anything else?" prompt.

Acceptance:
- [ ] J1 scoring matches the rules (give four worked cases in the report: key+extra unprompted = 4; key only then extra after prompt = 3; extra only = 2; unsafe only = 0).
- [ ] All eight scenarios render with the correct photo and icons; list any icon names that had to change.
- [ ] Options are in a different order on each play.

Shots: all eight scenarios (one each), J1 with the prompt shown.

### A8. Game 3: Praxis (drum beat)

Do: section 8 game 3. Two drum pads, demo, 10-second play, synthesised drum sound, metrics and score.

Acceptance:
- [ ] Demo alternates at 100 bpm; sound plays after the first touch (browser autoplay rule).
- [ ] Unit test for the scoring function with three synthetic tap sequences (perfect alternation = 2, sloppy = 1, one pad only = 0).
- [ ] Multi-touch does not break it (two fingers at once count as two taps).

Shots: demo state, play state.

### A9. Game 4: Drawing (loom pattern)

Do: section 8 game 4. Dot grid, drag to connect, undo, the pattern list, cube scoring.

Acceptance:
- [ ] A line can be drawn by touching one dot and then another, with no dragging; the first dot stays ringed until the second touch; touching the same dot again cancels.
- [ ] Lines snap dot to dot; diagonal and long lines are allowed; a line passing over a middle dot is stored as drawn (do not split it), but scoring treats (0,1)-(2,1) as present if drawn as one line or as two halves. Unit-test this.
- [ ] Unit tests for cube scoring: full cube = 3; front square only = 1; outline only = 1 (external lines) and so on. List the cases.
- [ ] Works with touch and with mouse.

Shots: target and empty grid, half-drawn, complete cube.

### A10. Game 2: Body

Do: section 8 game 2 with the exact `BodyFigure` SVG and hit centres. Commands 5 to 8 by tapping the figure; commands 1 to 4 with helper buttons (camera comes in B5).

Acceptance:
- [ ] A debug toggle on `/dev/components` overlays the hit circles on the figure; screenshot it and confirm each label sits on the right body part, and that the figure's left is on the viewer's right.
- [ ] Unit test: tapping (173, 365) scores "left knee" correct; tapping (127, 365) scores it incorrect.
- [ ] The game stops after five correct or eight commands.

Shots: figure with a command, figure with debug overlay, a helper-button command.

### A11. Game 6: Animal names (visual only) and full session

Do: section 8 game 6 in Phase A form (cue photos, microphone circle animation, helper "+1" counter, simulate mode). Then wire all six real games into the session runner and write a full session record with the 30-point score.

Acceptance:
- [ ] A complete session can be played start to finish; the saved record has six domain scores and a total (print it).
- [ ] Leaving mid-session with the home button saves a partial record.
- [ ] After finishing, `/p` shows "today's games are done".

Shots: game 6 cue, game 6 listening, `/p/done`, `/p` after completion.

### A12. Memory album

Do: `/p/album` (section 7.5) with the albums from `02_ASSAM_PACK.md` section 7.

Acceptance:
- [ ] Four albums with the listed covers and picture order; the family album appears only when photos exist.
- [ ] Viewer shows one large picture with label, prompt and big arrows; nothing scrolls.

Shots: album list, one picture from each album.

### A13. Guardian onboarding and consent. **GATE**

Do: `/g/onboarding` (section 7.6), all five steps, validation, mock ABHA, signature pad, plain consent record saved. `/g/consent` (7.10) with live toggles, ledger table (plain for now), withdraw-and-delete.

Acceptance:
- [ ] Nothing is written to the database before step 5 is confirmed (verify by checking table counts before and after).
- [ ] Research consent is off by default; the games consent cannot be turned off.
- [ ] "No Aadhaar number is collected" is visible on step 4.
- [ ] Changing a toggle on `/g/consent` adds a ledger row.
- [ ] Withdraw-and-delete really empties that patient's data (print counts).

Shots: each of the five steps, `/g/consent` with two ledger rows.

Gate note: the human should read the consent wording.

### A14. Guardian home, family album, care lessons

Do: `/g` (7.7), `/g/album` (7.8), `/g/learn` and the lesson page (7.9) with the eight lessons from `02_ASSAM_PACK.md` section 8. Include the "Make it easier" settings S1 to S7 and make each one change the patient area. Follow the family-area column of `04_ELDERLY_UI_GUIDELINES.md` section 12.

Acceptance:
- [ ] Each of S1 to S7 visibly changes the patient area (one before/after screenshot pair per setting), and the elderly-UI audit still passes with S1, S2 and S3 switched on together.
- [ ] Family-area text is 18px or more and targets are 56px or more.
- [ ] The three plain states (steady, watch, referred) each appear for the right seeded patient (switch patient in the console and screenshot each).
- [ ] No numbers other than "played on N of 7 days" appear on the guardian home.
- [ ] Adding a family photo makes it appear in the patient's "My family" album.
- [ ] All eight lessons render; Assamese step text shows English with a small "translation pending" note where `TODO-AS`.

Shots: `/g` for three patients, `/g/album` empty and with one photo, lesson list, one lesson.

### A15. ASHA alerts and sync screen

Do: `/a`, `/a/patient/:id` (7.11), `/a/sync` (7.12) with animated bundle movement on seeded bundle records and the connectivity toggles. Transport is visual only at this stage; keep the `SIMULATED` chip.

Acceptance:
- [ ] Exactly three alerts from the seed (Dhiren: decline; Rupali: voice; Bina: below cut-off). Abdul's "not playing" is **not** shown to the ASHA.
- [ ] There is no way to browse non-alert patients from the ASHA area.
- [ ] Layout is correct at 390x844 (phone) as well as 1280x800. On the phone, the main actions sit in the bottom half of the screen, text is 16px or more and targets are 56px or more (`04_ELDERLY_UI_GUIDELINES.md` section 12).
- [ ] Collect works with all signals off; deliver is disabled until PHC or 4G is on, with a one-line explanation.
- [ ] Marking an alert visited removes it and records the outcome.

Shots: `/a` at 390x844 and 1280x800, alert detail, `/a/sync` before collect, after collect, after deliver, envelope dialog.

### A16. Clinic list and patient record

Do: `/c` (7.13) and `/c/patient/:id` with the four tabs (7.14), charts from seeded data, FHIR tab showing a placeholder JSON for now.

Acceptance:
- [ ] Dhiren's overview shows a falling line with a shaded error band and a dashed baseline.
- [ ] Rupali's voice tab shows the jump in jitter and shimmer in the last three sessions.
- [ ] Domain maxima are 8, 5, 2, 3, 4, 8 and sum to 30.
- [ ] `UNCALIBRATED` chip and the disclaimer sentence are visible wherever a score or ability is shown.
- [ ] Charts are readable in a 1280x800 screenshot: axis labels present, no overlapping text.

Shots: `/c`, all four tabs for Dhiren, the voice tab for Rupali.

### A17. Offline, polish, Phase A demo. **GATE**

Do:
1. PWA: precache the app shell and all pack images; an `offline` chip appears when the network is off.
2. Walk the demo in `01_BUILD_SPEC.md` section 11 with the network disabled in the browser.
3. Fix any overflow, clipped Assamese text, or misaligned element found in the walkthrough.
4. Check 1024x600 and 800x1280 for the patient area.

Acceptance:
- [ ] With the dev tools set to offline after first load, every step of the demo works and every picture shows.
- [ ] A full set of screenshots of the walkthrough is in `reports/A17/`, numbered in order.
- [ ] `PROGRESS.md` lists all open gaps.

Gate note: this is the Phase A demo. The human decides whether to adjust visuals before the engines go in.

---

## Phase B: engines

### B1. IRT and adaptive selection

Do: `engine/irt/` per section 9.1: 3PL function, EAP estimator on a grid, time-weighted credit, Fisher information, item selection, the placeholder bank. Unit tests listed in 9.1. Then replace random item choice in the session runner and write `abilities` rows after each session.

Acceptance:
- [ ] All tests in 9.1 pass; list them.
- [ ] A scripted run (in a test) of 20 mostly-correct answers ends with theta above 1; 20 mostly-wrong ends below -1.
- [ ] After a real session the clinic chart for that patient gains a new point.

Shots: clinic overview before and after a played session.

### B2. Score and cut-offs

Do: `engine/rudas/` per 9.2; weekly "check" session versus daily practice; flag chips driven by the real function.

Acceptance:
- [ ] Unit tests for both schooling bands at the boundary values.
- [ ] The cut-offs live in one file with the clinician sign-off comment.

### B3. Acoustic biomarkers

Do: `engine/acoustic/` per 9.3 with the synthetic-signal tests. Wire into game 6 and the album mic button, gated by `consent.voice`. Live level ring and a small live pitch trace in game 6 for the helper. Store numbers only.

Acceptance:
- [ ] Synthetic tests pass (150 Hz tone, perturbed tone, silence).
- [ ] With microphone permission denied, game 6 still works with the helper counter.
- [ ] With `consent.voice` off, the microphone is never requested (verify and state how).
- [ ] No audio blob is ever written to the database (search the code for `MediaRecorder` and `Blob` in the engine and explain).
- [ ] After a session with voice, the clinic voice tab gains a point.

Shots: game 6 with live ring and pitch trace, clinic voice tab.

### B4. Triage

Do: `engine/triage/` per 9.5 with unit tests per rule. Alerts are now computed, not seeded.

Acceptance:
- [ ] On the seed data, the computed alerts equal the three expected for the ASHA and one family-only alert.
- [ ] Unit tests cover: just above and just below each threshold.

### B5. Camera pose

Do: `engine/pose/` per 9.4, MediaPipe model file bundled locally, used for body commands 1 to 4 when `consent.camera` is on and the camera is available; helper buttons remain.

Acceptance:
- [ ] Works offline (model loads from `/models/`).
- [ ] Camera turns on only during those commands and off afterwards (the browser camera indicator goes off).
- [ ] Left and right are not swapped: test by raising the right hand to the left shoulder in front of the camera; report the result. If you cannot test with a real camera, say so plainly and mark the task DONE WITH GAPS.

Shots: a body command with the camera preview and skeleton.

---

## Phase C: trust, records, sync, voice

### C1. Consent ledger

Do: hash-chained ledger per 10.3, "Verify ledger", engines read the latest entry.

Acceptance:
- [ ] Verify shows "intact"; after manually editing one entry in dev tools it shows "broken" at the right row.

### C2. FHIR R4 export

Do: `sync/fhir.ts` per 10.4, the Record tab viewer and download.

Acceptance:
- [ ] Unit test checks resource types, required fields and that every reference resolves inside the bundle.
- [ ] No invented LOINC or SNOMED codes.

Shots: Record tab with the bundle expanded.

### C3. Bundles, encryption, data-mule flow

Do: `sync/bundle.ts` and `sync/crypto.ts` per 10.5; a bundle is created at the end of each session when `consent.share` is on; collect and deliver now move real encrypted bundles between holders; deliver decrypts and updates clinic-side data; file export and import.

Acceptance:
- [ ] The payload stored for holder `asha` is ciphertext (show the first 60 base64 characters) and cannot be parsed as JSON.
- [ ] A session played on the patient side appears in the clinic view only after collect and deliver.
- [ ] Tampering with one byte of an exported bundle makes import fail with a clear message.
- [ ] With `consent.share` off, no bundle is created.

Shots: sync screen with a real new bundle at each of the three stages.

### C4. Recorded Assamese prompts

Do: a script `tools/make-audio-list.mjs` that writes `content/packs/assam/audio-script.csv` (key, Assamese text) for every string that `speak()` is called with. The human arranges recordings (a native speaker, or Bhashini TTS) and drops `<key>.mp3` files into `app/public/packs/assam/audio/`. `speak()` already prefers them.

Acceptance:
- [ ] The CSV lists every spoken key exactly once.
- [ ] With a test mp3 in place for one key, that prompt plays the file.

### C5. Final polish and demo script

Do: run the section 11 walkthrough offline again; write `docs/DEMO_SCRIPT.md` (five minutes, what to click, what to say, which commitment each step proves); close or carry every gap in `PROGRESS.md`.

---

## Phase D: next state

### D1. Second pack

Do: copy the pack structure for the next state the human names. Content only: manifest (the human supplies or approves every image), strings, sets, scenarios, albums, theme colours, border motif. Add a pack switcher to the demo console.

Acceptance:
- [ ] No file under `features/`, `games/`, `engine/` or `design/` changed.
