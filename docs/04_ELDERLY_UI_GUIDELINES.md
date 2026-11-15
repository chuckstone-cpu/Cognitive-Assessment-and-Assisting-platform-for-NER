# 04. UI guidelines for elderly users

This file is binding for every screen under `/p` (the patient area). Section 12 gives the lighter rules for the family, ASHA and clinic areas.

Where this file and `01_BUILD_SPEC.md` disagree, **this file wins**.

Each rule has an id (for example `T3`). Quote the id in reports when a rule is met by design, cannot be met, or needed a judgment call. Section 13 is the checklist to run before reporting any patient-area task; section 14 is an automated audit that must pass.

---

## 1. Who is holding the tablet

Design for this person, not for yourself.

| What changes with age or dementia | What it means on screen |
|---|---|
| Near vision is weak; many have cataract (blur, glare, colours look yellowed and washed out) | Very large text and pictures, strong contrast, no glare-white screens, never rely on blue versus green or on pale colours |
| Hearing loss, mostly of high-pitched sounds | Slow, clear, lower-pitched speech; every spoken thing is also shown; nothing depends on a beep |
| Hands shake, fingers are dry, touch is slow, a press may last a second or slide a little | Huge targets far apart; a slow or wobbly press still counts; no drag, swipe, double-tap or long-press required |
| Short-term memory and attention are reduced | One thing per screen; instructions stay visible; nothing has to be remembered from an earlier screen except the memory game itself |
| New things cause worry; mistakes cause shame and refusal | Nothing ever says "wrong"; nothing rushes; the same layout every day |
| Many never went to school and have never used a touchscreen | No reading needed; no menus, settings, keyboards or logins; the first screen teaches touching |
| A family member is usually sitting beside them | Helper controls exist but are small, separate and clearly not for the patient |
| Used on a verandah, in a kitchen, in daylight, on a lap or a stool | Works in bright light, works when the tablet is tilted, screen never sleeps mid-game |

The person is an adult with a lifetime of skill. The app must feel respectful: calm, plain, grown-up. Not a children's game, not a hospital form.

---

## 2. Layout (L)

- **L1. One task per screen.** One question, one instruction, one set of choices. Never two questions together.
- **L2. Nothing scrolls**, in any direction, at 1280x800 and at 1024x600. If content does not fit, remove content.
- **L3. Fixed zones, identical on every patient screen:**

  ```text
  +--------------------------------------------------------------+
  | gamosa border (28px)                                         |
  | [Speak 96]          progress dots               [Home 96]    |  top bar, 112px
  |--------------------------------------------------------------|
  |                                                              |
  |   instruction text (max 2 lines)                             |
  |                                                              |
  |   content: picture(s) / choices / game                       |
  |                                                              |
  |--------------------------------------------------------------|
  | helper strip (left, small)            [ main action button ] |  bottom bar, 128px
  +--------------------------------------------------------------+
  ```

  Speak is always top-left. Home is always top-right. The main action button (Start, Next, Done) is always bottom-right. They never move, never swap, never disappear while active.
- **L4. At most four choices** on a screen. The only exception is the memory recall grid (eight tiles, rule P6).
- **L5. Safe margins.** No touch target within 32px of any screen edge (people grip the bezel and rest a palm there).
- **L6. Left-handed mode.** A guardian setting mirrors the bottom bar (main action bottom-left). Default is right-handed.
- **L7. Empty space is good.** Do not fill gaps with decoration. The only decoration is the gamosa border at the top.
- **L8. Depth of two.** Home, then one activity. No sub-menus, tabs, drawers, accordions, carousels or pop-up menus in the patient area.
- **L9. No modal dialogs or toasts** in the patient area. Anything that needs saying gets its own full screen.
- **L10. Landscape only.** Lock orientation where the browser allows. In portrait, stack the same zones; do not design a different layout.

---

## 3. Touch (T)

At the target tablet (10 inch, 1280x800), 96 CSS px is about 16 mm, the size at which older adults tap reliably.

- **T1. Minimum target 96x96 px.** Choice tiles at least 220x220 (176x176 allowed only at 1024x600). The whole tile is the target, picture and label together.
- **T2. Minimum gap 24 px** between any two targets. 32 px between choice tiles.
- **T3. Tap only.** No gesture is ever required: no swipe, drag, double-tap, long-press, pinch or two-finger action. The drawing game offers tap-then-tap (rule G4).
- **T4. A slow press is a tap.** Fire the action on finger-up, whatever the press duration. Never open a context menu or select text on long press.
- **T5. A wobbly press is a tap.** If the finger moves up to 30 px between down and up and ends inside the target (or within 16 px of it), it counts.
- **T6. Ignore accidental repeats.** After a target is activated, ignore further taps on it for 600 ms. A double-tap must never skip a screen: on each new screen, ignore all input for the first 500 ms.
- **T7. Palm tolerance.** Outside the drum game, if three or more touches are down at once, ignore them all. A second touch resting on the screen must not block the first finger's tap.
- **T8. Immediate acknowledgement.** Within 100 ms of finger-down the target shows a pressed state (scale 0.97 and a 6px ink outline). On activation: a short low "tock" sound (about 400 Hz, 60 ms) and a 15 ms vibration where supported. The acknowledgement is identical for every answer; it means "I felt your touch", never "correct".
- **T9. No hover, no focus-only content.** Everything is visible without touching.
- **T10. Disabled means absent or obvious.** Prefer not showing a button until it can be used. If shown disabled, it is grey with a dashed outline and it still gives the "tock" and replays the instruction when touched. A silent dead button reads as "broken".
- **T11. Block browser gestures** in the patient area: no pull-to-refresh, pinch-zoom, double-tap zoom, text selection, image drag, context menu or edge back-swipe. (`touch-action: manipulation`, `overscroll-behavior: none`, `user-select: none`, `-webkit-touch-callout: none`, prevent `contextmenu`.)

---

## 4. Text (X)

- **X1. Sizes.** Instruction 32 px or more, weight 600. Labels under pictures 28 px, weight 600. Any other patient-area text 24 px or more. Nothing below 24 px except the helper strip (rule H2).
- **X2. Short.** An instruction is one sentence, at most 10 words, at most two lines. If the pack string is longer than two lines at 1024 px wide, report it; do not shrink the font.
- **X3. Always visible.** The instruction stays on screen for the whole task. It is never replaced by a spinner, a caption or an animation.
- **X4. Plain forms.** Left-aligned or centred, never justified. No italics, no underlines, no all-capitals, no thin weights, no condensed fonts, no text shadows.
- **X5. Never on a picture.** Text sits on a plain surface: cotton, white, or a solid colour bar.
- **X6. No digits to read.** No scores, percentages, clock times, counters or step numbers in the patient area. Progress is shown by dots; earned rewards by flowers.
- **X7. Respectful address.** Assamese uses আপুনি forms. English uses plain "you", no "sweetie", no exclamation marks beyond the pack strings.
- **X8. Never truncate.** No ellipsis. Assamese line height 1.35 or more so matras and conjuncts are not clipped; check ৰ, ৱ, ঁ and stacked conjuncts in screenshots.
- **X9. The word "test" never appears.** It is a খেল (game). Words like score, fail, wrong, error, level and time are also banned from the patient area.

---

## 5. Colour and contrast (C)

- **C1. Text contrast 7:1 or more.** Patient-area text is `--c-ink` on `--c-surface` or `--c-card`, or white on `--c-primary`, `--c-positive` or `--c-info`. `--c-ink-soft` is not used for patient-area text.
- **C2. Edges contrast 3:1 or more.** Every button, tile and input has a visible boundary: tiles get a 3 px `--c-ink` border in the patient area (not the 1 px hairline used elsewhere), buttons have solid fills.
- **C3. Never colour alone.** A state is always shown by two things: selected = thick red border **and** a tick badge **and** slight enlargement; done = filled dot **and** a tick.
- **C4. No red-for-wrong, green-for-right** in the patient area. Red is the brand colour. Nothing signals correctness.
- **C5. No glare.** The page background is the cotton tone, never pure white full-screen. No large areas of saturated colour except the main action button.
- **C6. No colour pairs that cataract blurs together:** blue next to green, yellow on white, pale grey on white, purple next to blue. The tea green and Brahmaputra blue are never used as a pair of choices.
- **C7. Flat and calm.** No gradients, patterns or photographs behind content. No blinking, flashing or colour cycling.
- **C8. High-contrast mode** (guardian setting): borders 5 px, surfaces pure white, all text weight 700, pressed outline 8 px.

---

## 6. Pictures and icons (P)

- **P1. Photographs for things, icons for actions.** A cow is a photo. "Listen", "home", "next" are icons. Never an abstract icon for a real object when the manifest has its photo.
- **P2. One subject, filling the tile.** Use the manifest `focus` so the object is centred. If the subject is small in the frame (assets with `quality_note`), do not use it in a game.
- **P3. Size.** Game pictures at least 220 px square. Single-picture screens use the largest square that fits.
- **P4. Every picture has its word** under it (28 px) and speaks its word when touched.
- **P5. Every icon has a word** next to or under it. No icon-only buttons except Speak and Home, which are taught on the first-run screen (rule N5) and keep the same picture forever: a speaker and a house.
- **P6. Recall grid.** Eight tiles in a 4x2 grid at the left; the Done button stays in its usual bottom-right place. Tiles 220 px at 1280x800 and 176 px at 1024x600. In "larger pictures" mode (rule S2) show the eight as two screens of four with a Next button.
- **P7. Same picture, same thing.** An item always uses the same photo everywhere. Do not show two different photos for "tea".
- **P8. No cartoons, mascots, avatars, clip-art or stickers.** No emoji.
- **P9. Icons are bold.** 48 px or larger, stroke 2.5 or more, `--c-ink` or white. Use only plain, literal icons (house, speaker, arrow, tick, hand, microphone).

---

## 7. Sound and speech (A)

- **A1. Everything is spoken and shown.** Each screen speaks its instruction once on arrival. Speech never carries information that is not also on screen, and the reverse.
- **A2. Slow and clear.** Speech rate about 0.85 of normal, a 300 ms pause before speaking, natural lower pitch. Recorded prompts (task C4) should be a calm adult voice, not a child or a cheerful announcer.
- **A3. Replay any time.** The Speak button repeats the instruction as often as wanted, with no penalty and no change to the screen.
- **A4. Speech and touch do not fight.** Touching a choice while the instruction is still speaking stops the speech and accepts the touch. Response time for the engine is measured from the end of the first playback, or from the touch if it came earlier (then record `answeredDuringSpeech: true`).
- **A5. One sound at a time.** No background music. No overlapping clips. No sound longer than 300 ms except speech and the drum.
- **A6. Low, soft sounds.** Feedback sounds sit below 1 kHz. No high beeps, chimes, buzzers or alarm tones.
- **A7. Sound check at the start.** The first-run screen plays a greeting and asks the helper "Could they hear it?" with louder / fine buttons (helper strip). Store the volume.
- **A8. Works silent.** With the tablet muted, every screen is still usable from the visible text and pictures.

---

## 8. Time and pace (M)

- **M1. No time pressure, ever.** No visible clock, countdown, shrinking bar or "hurry" cue. Timed tasks (drum, animal names) end quietly; the screen simply says thank you.
- **M2. Nothing changes without a touch.** No auto-advance, no auto-dismiss, no carousel. The only self-moving things are demonstrations inside a game (pictures shown one by one, the drum demo), and they can be replayed.
- **M3. Slow demonstrations.** Each picture in a sequence stays 3 seconds or more. The drum demo runs at walking pace.
- **M4. Waiting is allowed.** After 20 seconds with no touch, replay the instruction once. After 60 seconds, show the rest screen: a calm photo, "অলপ জিৰণি লওক", and two big choices with pictures: continue, or stop for today. Never log the person out or reset the task.
- **M5. Short sessions.** A session is designed for 10 to 12 minutes. If 15 minutes pass, offer the rest screen after the current game.
- **M6. Gentle motion.** Transitions are a 250 ms fade or a short slide. No bounce, spin, parallax, confetti or shake. Honour `prefers-reduced-motion` by removing motion entirely.
- **M7. No loading spinners.** Everything a session needs is loaded before Start becomes available.
- **M8. Screen stays awake** during a session (Screen Wake Lock where available).

---

## 9. Feedback and mistakes (F)

- **F1. Errorless.** No answer is ever marked right or wrong to the patient. No tick for correct, no cross, no colour change, no sound difference, no "try again", no correction shown.
- **F2. Warm and identical.** After each task: the same calm acknowledgement ("ধন্যবাদ"). After each game: "বৰ ভাল" and one flower. Rewards are for taking part and are the same every day.
- **F3. Everything can be undone before Done.** Selected tiles unselect on a second touch. The drawing game has Undo. Nothing is final until the main action button.
- **F4. Done is always available.** The person may finish a task with nothing selected. Do not force an answer.
- **F5. Leaving is safe.** Home during a game goes to a full screen with two picture choices: keep playing, or stop for today. Progress so far is saved. No "are you sure you want to lose your progress" wording.
- **F6. The app never blames.** If the microphone or camera fails, switch silently to the helper method. No error text, no permission prompt, no technical words in the patient area.
- **F7. End on a success.** The last task of every session is one the person can do: the session closes with an album picture and thanks, not with the hardest item.
- **F8. No comparison.** No "better than yesterday", no streaks, no "you missed a day".

---

## 10. Navigation and first run (N)

- **N1. Home has three things:** the greeting, one big Start button, and two smaller buttons (album, family). Nothing else.
- **N2. One way forward.** Inside a session the only navigation is the main action button and Home. There is no back button; nothing needs going back.
- **N3. Progress as dots.** Six dots, no numbers. The current dot has a ring.
- **N4. No keyboard, no forms, no login, no settings** in the patient area. All setup is done by the guardian under `/g`.
- **N5. First-run teaching screen** (shown once, and again from the helper strip): three steps, one per screen, each with a big picture of a hand touching the thing: (1) touch the speaker to hear again, (2) touch a picture to choose it, (3) touch the red button to go on. Each step waits until the person actually does it.
- **N6. Permissions are never asked mid-session.** Microphone and camera permission prompts are triggered from the guardian onboarding, with an explanation, so the patient never sees a browser dialog.
- **N7. The app opens on the patient home** when installed on the patient's tablet (a setting on the demo console chooses this); the role picker is for demos.

---

## 11. Helper strip and per-game rules

### Helper strip (H)

- **H1. Place.** Bottom-left of the bottom bar, inside a rounded outline labelled with a small "helper" icon (two people). It never sits next to the main action button.
- **H2. Look.** Deliberately smaller and quieter than patient controls: buttons 64 px, text 18 px, outline style. It is the only place in the patient area allowed below the T1 and X1 sizes.
- **H3. Contents by game:** "did it / did not" (body game), "+1" (animal names), "show again", "sound louder / softer", "show the teaching screen". Nothing that reveals answers.
- **H4. Hidden when not needed.** If a game has no helper action, the strip is absent.
- **H5. Helper actions are recorded** in the session data (`helperAssisted: true`) so the clinic view can tell assisted results from unassisted ones.

### Per-game rules (G)

- **G1. Memory.** Pictures appear one at a time for 3 seconds each with the spoken word, then all four together. Touching each one speaks it again. In recall, tiles keep the same photos as in learning.
- **G2. Body.** The figure is at least 440 px tall. The touched spot always shows the same soft gold ring, whichever part was touched. The instruction names the part in words and is repeatable.
- **G3. Drum.** Each pad is at least 300 px across with 64 px between pads. Any touch anywhere on a pad counts. This is the one screen where two fingers at once are valid.
- **G4. Drawing.** Two ways to draw a line, both always active: touch one dot then touch another (default, taught in the intro), or drag between them. A touched dot stays highlighted (thick ring) until the second dot is touched; touching the same dot again cancels. Dots are 28 px drawn with a 48 px touch radius. Undo is a labelled 96 px button, not just an icon.
- **G5. Judgment.** The photo takes the top half; the choices the bottom half. First touch on a choice selects it and speaks it. The question is spoken before the choices become active.
- **G6. Animal names.** The microphone picture is large and calm, with a slow breathing ring that responds to voice. No waveform, no numbers. The cue photos stay until the person starts speaking, then fade.

---

## 12. The other three areas

These users are not patients, but the family member may also be old, and the ASHA works outdoors on a phone.

| Rule | Family (`/g`) | ASHA (`/a`) | Clinic (`/c`) |
|---|---|---|---|
| Minimum text | 18 px body, 22 px headings | 16 px body, 20 px headings | 14 px body |
| Minimum target | 56 px high | 56 px high, full-width buttons | 40 px |
| Contrast | 7:1 body text | 7:1 (sunlight) | 4.5:1 |
| Language | Plain words, no medical terms, Assamese first | Plain words, Assamese first | Clinical terms allowed, English first |
| Numbers | Only "N of 7 days" | Only counts of people and days | Full data |
| Reading load | One idea per card, a Speak button on every explanation | Three lines per alert at most | Dense is fine |
| Input | As few fields as possible, dropdowns over typing, numeric keypad for phone number | One-tap outcomes, no typing | Normal forms |
| One-hand use | Not required | Required: primary actions in the bottom half of the screen | Not required |
| Scrolling | Allowed, vertical only | Allowed, vertical only | Allowed |
| Dialogs | Allowed for confirmations, with large buttons and plain words | Same | Same |

Rules C3 (never colour alone), X4 (plain text forms), X8 (never truncate Assamese), P8 (no cartoons or emoji) and M6 (gentle motion) apply everywhere.

Guardian settings that change the patient area (under `/g`, section "Make it easier"):

- **S1. Larger text:** all patient text plus 20%.
- **S2. Larger pictures:** at most two choices per screen instead of four; recall grid paged as in P6.
- **S3. High contrast:** rule C8.
- **S4. Slower speech:** rate 0.7.
- **S5. Louder and vibrate:** volume up one step and vibration on every prompt.
- **S6. Left-handed:** rule L6.
- **S7. No camera / no microphone:** forces the helper methods.

Store these per patient. Each has a one-line explanation and a Speak button.

---

## 13. Checklist before reporting a patient-area task

Go through this on the real screen at 1280x800 and at 1024x600. Paste it into the report with each line ticked or explained.

```text
Layout   [ ] L1 one task  [ ] L2 no scroll (both sizes)  [ ] L3 zones in place  [ ] L4 max 4 choices  [ ] L5 32px edge margin
Touch    [ ] T1 targets >= 96px  [ ] T2 gaps >= 24px  [ ] T3 tap only  [ ] T4/T5 slow and wobbly press work
         [ ] T6 no double-tap skip  [ ] T8 pressed state + tock  [ ] T11 browser gestures blocked
Text     [ ] X1 sizes  [ ] X2 max two lines  [ ] X3 instruction stays  [ ] X6 no digits  [ ] X8 nothing clipped  [ ] X9 no banned words
Colour   [ ] C1 7:1 text  [ ] C2 3px borders  [ ] C3 two cues per state  [ ] C4 no right/wrong colour
Pictures [ ] P1 photos for things  [ ] P3 >= 220px  [ ] P4 word under each  [ ] P7 same photo as elsewhere
Sound    [ ] A1 spoken and shown  [ ] A3 replay works  [ ] A4 touch during speech works  [ ] A8 usable muted
Pace     [ ] M1 no visible timer  [ ] M2 nothing auto-advances  [ ] M4 idle handling  [ ] M6 gentle motion
Feedback [ ] F1 no right/wrong shown  [ ] F3 undo before Done  [ ] F5 Home is safe  [ ] F6 no error text
Helper   [ ] H1/H2 strip small and separate  [ ] H5 assistance recorded
```

How to try T4, T5 and T6 by hand (or in a Playwright test): press and hold a button for 2 seconds then release (must activate once); press, slide 25 px, release (must activate); tap the Next button twice within 300 ms (must advance one screen only).

---

## 14. Automated audit (must pass)

Build `app/tools/audit-elderly.mjs` in task A2 and run it with `npm run audit:elderly`. It opens every patient-area route and every game state reachable through a `?state=` debug parameter, at 1280x800 and 1024x600, and fails with a list of offending elements when any of these is true:

| Check | Rule | How |
|---|---|---|
| Page scrolls | L2 | `scrollHeight > innerHeight` or `scrollWidth > innerWidth` on the document or any child |
| Small target | T1 | Any `button`, `[role=button]`, `a`, or `[data-touch]` with a bounding box under 96x96, unless inside `[data-helper-strip]` (then under 64x64) |
| Crowded targets | T2 | Any two targets closer than 24 px edge to edge |
| Edge target | L5 | Any target within 32 px of the viewport edge |
| Small text | X1 | Any visible text node with computed `font-size` under 24 px outside `[data-helper-strip]` (under 18 px inside it) |
| Low contrast | C1 | Text colour against its effective background under 7:1 |
| Too many choices | L4 | More than 4 `[data-choice]` elements, unless the container has `data-recall-grid` |
| Form control | N4 | Any `input`, `textarea`, `select` or `[contenteditable]` |
| Digits shown | X6 | Any visible text matching `[0-9০-৯]` outside `[data-helper-strip]` |
| Banned word | X9 | Visible text containing test, score, wrong, fail, error, level, time (English) in the patient area |
| Clipped text | X8 | Any element with `text-overflow: ellipsis`, or text whose `scrollWidth > clientWidth` |
| Missing picture | P | Any `MISSING:` box from `PackImage` |

Mark elements accordingly in the components: `data-touch`, `data-choice`, `data-recall-grid`, `data-helper-strip`. The audit prints one line per failure: route, state, rule id, element text or selector, measured value.

A patient-area task is not DONE while the audit fails. If a rule truly cannot be met on a screen, stop and report it under "Blocked / questions" with the rule id; do not add an exception to the audit yourself.
