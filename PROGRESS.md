# Progress

One line per task. Statuses: DONE, DONE WITH GAPS, BLOCKED.

| Task | Name | Status | Date | Screenshots |
|---|---|---|---|---|
| A0 | Project setup | DONE | 2026-11-15 | [reports/A0/](reports/A0/) |
| A1 | Pictures: download and review gallery (GATE) | DONE | 2026-11-15 | [reports/A1/](reports/A1/) |
| A2 | Design system and kitchen sink (GATE) | DONE | 2026-11-15 | [reports/A2/](reports/A2/) |
| A3 | App shell, routes, language, role picker | DONE WITH GAPS | 2026-11-30 | [reports/A3/](reports/A3/) |
| A4 | Seed data and demo console | DONE | 2026-11-30 | [reports/A4/](reports/A4/) |
| A5 | Patient home and game frame | DONE WITH GAPS | 2026-11-30 | [reports/A5/](reports/A5/) |
| A6 | Game 1: Memory (learn and recall) | DONE WITH GAPS | 2026-11-30 | [reports/A6/](reports/A6/) |
| A7 | Game 5: Judgment | DONE WITH GAPS | 2026-12-01 | [reports/A7/](reports/A7/) |
| A8 | Game 3: Praxis (drum beat) | DONE WITH GAPS | 2026-12-01 | [reports/A8/](reports/A8/) |
| A9 | Game 4: Drawing (loom pattern) | DONE WITH GAPS | 2026-12-01 | [reports/A9/](reports/A9/) |
| A10 | Game 2: Body | DONE WITH GAPS | 2026-12-01 | [reports/A10/](reports/A10/) |
| A11 | Game 6: Animal names and full session | DONE WITH GAPS | 2026-12-01 | [reports/A11/](reports/A11/) |
| A12 | Memory album | DONE WITH GAPS | 2026-12-01 | [reports/A12/](reports/A12/) |
| A13 | Guardian onboarding and consent (GATE) | DONE WITH GAPS | 2026-12-02 | [reports/A13/](reports/A13/) |
| A14 | Guardian home, family album, care lessons | DONE WITH GAPS | 2026-12-02 | [reports/A14/](reports/A14/) |
| A15 | ASHA alerts and sync screen | DONE WITH GAPS | 2026-12-02 | [reports/A15/](reports/A15/) |
| A16 | Clinic list and patient record | DONE WITH GAPS | 2026-12-02 | [reports/A16/](reports/A16/) |
| A17 | Offline, polish, Phase A demo (GATE) | DONE WITH GAPS | 2026-12-02 | [reports/A17/](reports/A17/) |
| B1 | IRT and adaptive selection | DONE WITH GAPS | 2026-12-03 | [reports/B1/](reports/B1/) |
| B2 | Score and cut-offs | DONE | 2026-12-03 | [reports/B2/](reports/B2/) |
| B3 | Acoustic biomarkers | DONE WITH GAPS | 2026-12-03 | [reports/B3/](reports/B3/) |
| B4 | Triage | DONE | 2026-12-04 | [reports/B4/](reports/B4/) |
| B5 | Camera pose | DONE WITH GAPS | 2026-12-04 | [reports/B5/](reports/B5/) |

## Open gaps

Carried forward until closed.

| # | Raised in | Gap | Status |
|---|---|---|---|
| 1 | A0 | Atkinson Hyperlegible ships only weights 400 and 700. The spec asks for 600 on Latin text (section 6.2); the browser will draw Latin 600 with the 700 file. Assamese 600 is real (Noto Sans Bengali has it). Needs a decision from the human. | Open |
| 2 | A0 | The font tokens in section 6.1 put `system-ui` ahead of Noto Sans Bengali in the body font list. On the dev machine Assamese still draws with Noto Sans Bengali, but on a device whose system font has Bengali glyphs the system font could win. To be checked on the target Android tablet. | Open |
| 3 | 02_ASSAM_PACK 4.3 | No photograph for: mustard oil bottle, wooden plough, umbrella, spectacles, medicine strip, walking stick, mosquito net, mobile phone. `IconTile` is used instead. | Open |
| 5 | A1 | Square (`tile`) crops cut the subject on four wide photographs: `fish` (head and tail cut), `radio` (right third cut), `xorai` (outer two trays cut), `torch` (both ends cut). `fish`, `xorai` are in memory sets. Human to decide at the A1 gate: accept, or change the manifest `focus`. | Open |
| 6 | A1 | Pictures are served at original size (33 MB for 90 files, largest 1.1 MB). The optional 480px and 960px copies (02_ASSAM_PACK 4.1 rule 5) are not generated yet; to be decided before the offline work in A17. | Open |
| 4 | 02_ASSAM_PACK 3 and 8 | All Assamese strings need a native-speaker check; care-lesson step text is `TODO-AS`. | Open |
| 7 | A2 | White text on the brand fills was 6.83:1 against the audit's 7:1. Decided by the project owner on 2026-11-29: white text on `--c-primary`, `--c-positive`, `--c-info` needs 4.5:1; all other patient text 7:1. Audit updated. | Closed |
| 8 | A2, A3 | Strings not in the pack doc, English only, Assamese `TODO-AS` (all in `app/src/pack/assam/stringsExtra.ts`): ui.step, ui.close, ui.demo, ui.demoConsole, ui.photoCredits, ui.photoCredits.intro, .picture, .author, .licence, .source, .noAuthor, .open, ui.placeholder, ui.notFound, ui.backToStart, g.album.title, a.detail.title, c.record.title., plus for the patient area (A5): p.partOfDay.morning, .midday, .evening, teach.speaker, teach.picture, teach.button, teach.again, p.stopToday, g5.intro. **These show in English inside the patient area until a native speaker writes them.** The ASHA's full name in Assamese is also TODO-AS (pack people.ts)., plus common.undo ("Undo", drawing game, A9)., plus album.talk ("Talk about it", album viewer, A12)., plus about 150 family, ASHA and sync strings for A13 to A15, all in `app/src/pack/assam/stringsRoles.ts`. **The family and ASHA screens show mostly English in Assamese mode until these are written.** | Open |
| 9 | A2 | `Button md` was 48px; the family and ASHA areas now use a new `lg` size (56px, 18px text). The language toggle and footer links are 56px too. | Closed |
| 10 | A3 | The manifest has no author for `market` (CC BY 2.0, which requires attribution). The credits dialog says "Not recorded in the manifest". The author needs to be read from https://commons.wikimedia.org/wiki/File:Assamveggie.jpg and added to the manifest by the human. | Open |
| 11 | A3 | `speak()` is built but no voice was heard: the test browser has no voices, so every prompt fell back to silence. To be checked on the target tablet and in desktop Chrome. Chrome also refuses speech until the first touch on a page, so the on-arrival prompt of the very first screen may be silent. Since A17, speak() no longer asks the server whether a recording exists (that failed offline): the pack lists its recordings in `audioClips` (empty until C4). | Open |
| 12 | A3 | The Family card opened onboarding every time. Since A13 it opens /g once consent is in place. | Closed |
| 13 | A5 | The spec says to speak `p.greeting.audio` and `p.finished.audio`; those keys are not in the pack, so the screens speak `p.greeting` and `p.finished.title`. Recordings (task C4) can use these keys. | Open |
| 14 | A5 | Only Joymoti has a guardian (the spec names one). The family screen for the other patients shows the phone picture without a name, and the ASHA detail (A15) will have no guardian phone for them. | Open |
| 15 | A5 | The sound check on first run (rule A7: "could they hear it?", louder / fine) is not built. | Open |
| 16 | A6 | The hard band of the memory game (six things, twelve tiles) is not offered: the pack has no six-item lists. | Open |
| 17 | A6 | At 1024x600 the eight recall tiles are shown as two pages of four (the S2 layout from rule P6), because two rows cannot fit between the fixed top and bottom bars. Needs the human's OK. | Open |
| 18 | A6 | In English mode, long picture labels (for example "Tamul paan (areca nut and betel leaf)") wrap to several lines and may not fit the patient tiles. The audit runs in Assamese only. | Open |
| 19 | A6 | The easy-band distractor pairs (S2 with S4, S3 with S5, and so on) are my choice; the pack doc gives only the S1 with S6 example. | Open |
| 20 | A7 | J1's photo `highway` carries a quality note (800px wide; tile or thumb only, never hero; rule P2 says notes keep a picture out of games). The pack doc assigns it to the scored scenario, so it is used, at card size (267x200 on 1280x800, 128x176 on 1024x600), never full width. Human to confirm or supply a better road photo. | Open |
| 21 | A7 | At 1024x600 the judgment photo and choices cannot be stacked inside the fixed zones (the choices alone take the height), so the photo sits to the left of the choices at 128x176, instead of on the top half (rule G5). Needs the human's OK. | Open |
| 22 | A8 | Rule G3 asks for drum pads at least 300px across. At 1024x600 only about 250px of height is free inside the fixed zones, so the pads are 249px there (300px at 1280x800), and the drum photo strip is left out. Needs the human's OK. | Open |
| 23 | A9 | Rule G4 asks for 110px dot spacing and a 48px touch radius. At 1024x600 the grids shrink to 67px spacing and a 30px radius to fit (full size at 1280x800). Each grid is one touch surface with nearest-dot hit-testing, so the audit's 24px gap rule does not apply between dots (at full size the 96px touch circles are 110px apart). Needs the human's OK. | Open |
| 24 | A9 | The practice patterns (square, square with diagonal, house, diamond in a square, cube with an offset square) are drawn on the grid by me; the spec names them but gives no coordinates. Only the cube is scored. | Open |
| 25 | A10 | The figure screens have no bottom bar (no helper strip and no main action there), so the figure can be 440px tall on 1280x800 (rule G2); inside the normal zones it would be 390px. On 1024x600 it is 345px. Needs the human's OK. | Open |
| 26 | A10 | The figure's two skin and trouser colours (#C9A37C, #F3EDE0) come from the spec's SVG and are not in the token list. Kept exactly as the spec says. | Open |
| 27 | A10 | Commands 1 to 4 use an icon as the illustration (feet, hand, hand, ear); the spec does not say which picture to show. The camera check is task B5. | Open |
| 28 | A11 | The cue `cow` carries a quality note (subject small), and rule P2 keeps such pictures out of games, but the spec names rhino, cow and duck. Kept as the spec says; the human may want another cow photo. | Open |
| 29 | A11 | The spec says the cue photos fade after 3 seconds; rule G6 says they stay until the person starts speaking. G6 wins: they go at the first counted name. | Open |
| 30 | A11 | The helper's +1 counter has a 250ms repeat guard instead of 600ms (rule T6), so a family member counting quickly does not lose names. Patient controls keep 600ms. | Open |
| 31 | A12 | In the viewer the gentle prompt is the instruction line at the top (rule L3), not under the picture; the picture's word is under the picture. The word and the prompt are spoken together. | Open |
| 32 | A12 | `ferry` carries a quality note, so in the viewer it is shown square (tile) rather than large. | Open |
| 33 | A13 | The Assam district list (35 districts, with Sribhumi shown as "Sribhumi (Karimganj)") is not in the pack doc; it needs checking by the team. | Open |
| 34 | A13 | Withdraw-and-delete keeps the patient's name and one "withdraw" ledger entry; everything else recorded about the patient is deleted. The "Verify the record" button is shown disabled until the hash chain (task C1). The signature drawing is not stored, only that it was drawn. | Open |
| 35 | A14 | Plain states: an ASHA visit alert (sustained decline, sudden voice change) gives "referred"; a clinic-review alert (low score twice) gives "watch"; otherwise "steady". So Dhiren and Rupali are referred, Bina is watch, Joymoti and Abdul are steady (Abdul's card also says "No games for 5 days"). The spec does not say which seeded patient should show "watch"; please confirm. | Open |
| 36 | A14 | Section 12 allows no numbers on the guardian screens except "N of 7 days", so the album card shows thumbnails instead of a photo count, the lesson cards leave out "2 min", and step numbers are kept only inside a lesson. | Open |
| 37 | A14 | S4 (slower speech) and S5 (louder, vibrate) change sound, not the screen; they are checked by capturing the speech rate, volume and vibration calls, not by screenshots. S7 removes the album's talk button (the games already use helper buttons in Phase A). | Open |
| 38 | A14 | With larger text on 1024x600, picture tiles use the smallest allowed size (178px) with a wide crop so two-line labels fit. | Open |
| 39 | A15 | "N are fine" counts the 5 seeded patients without an ASHA alert (the spec's example says 47). Only Joymoti has a family phone; the other alert details say "No family contact on record". | Open |
| 40 | A15 | Bundles move between local stores (simulated, as in the spec). Their SHA-256 and ciphertext stay empty until task C3; the envelope says so with a SIMULATED chip. | Open |
| 41 | A16 | The cut-offs now live in `app/src/engine/rudas/cutoffs.ts` with the clinician sign-off comment; the seed still uses its own copy of the same two numbers until B2 wires everything to the one file. | Closed in B2: the seed, the live sessions and every flag chip use engine/rudas. |
| 42 | A16 | The Record tab shows a placeholder FHIR shape (Patient plus one Observation per domain), clearly tagged; the full validated bundle is task C2. The overall ability band is the mean of the six domain estimates with SE = sqrt(sum of SE^2)/6 (independent dimensions), on seeded numbers. | Open |
| 43 | A16 | Sessions played live in the patient area have domain scores but no ability rows until B1, so they do not yet add points to the clinic charts. | Closed in B1: each played domain writes an ability row; the chart gains a point per live session. |
| 44 | A17 | The service worker precaches 123 files (33.8 MB, including all 90 pictures) on first load; it only runs in the production build (`npm run build` then `npm run preview`), not in the dev server. | Open |
| 45 | A17 | Portrait (800x1280): content rows wrap onto more lines and recall pages its eight tiles as 4 + 4 (rule L10, same zones). | Open |
| 46 | A17 | The app icon is an SVG of the japi mark; Android may also want PNG icons (192px, 512px) for installing to the home screen. | Open |
| 47 | B1 | One item per domain per session: each game gives a single response (memory recall, one body round, one drum test, one pattern, one scenario, one naming minute), so the "stop after 3 items" rule never triggers. A second or third item per domain would need more games per session. | Open |
| 48 | B1 | Body, praxis and language have a single task each, so their bank is one medium item: they are estimated adaptively but there is nothing to select. Memory has no hard band (the pack has no 6-item lists); judgment has easy (3 options) and medium (4 options) only. | Open |
| 49 | B1 | Response-time baselines use live sessions only (the seed stores per-answer times, the live games per-game times), so time weighting starts after a patient's third live session. | Open |
| 50 | B1 | A live session's prior is the last estimate widened to SD 0.5 (section 9.1), so after one item the standard error is about 0.48, wider than the seeded ~0.35: the clinic band visibly widens at live points. | Open |
| 51 | B1 | A domain not played in a session (left half way) carries its previous estimate forward, marked `carried`, so the session mean is still over six domains. | Open |
| 52 | B2 | Only the weekly check has a total out of 30; practice sessions (adaptive items) have none, in the seed and live. The record's overview lists the last four weekly checks, each flagged by `screen()` in engine/rudas. | Open |
| 53 | B3 | The voice is only measured when the latest consent entry allows voice. Seeded patients have no consent entry until a guardian completes onboarding, so for them game 6 uses the helper counter (and the album talk button only animates). | Open |
| 54 | B3 | Jitter and shimmer are frame-level approximations (10 ms frames), not cycle-by-cycle as in Praat; HNR is the autocorrelation approximation from section 9.3. The live numbers are not on the same scale as the seeded ones until tested on real voices. | Open |
| 55 | B3 | Words are counted as speech bursts (no recognition), so any sound burst counts, including "umm" or background talk; the helper's "+1" overrides once used. Tested with a synthetic voice file as the fake microphone, not a real person. | Open |
| 56 | B3 | Album talk is measured and stored (marked `source: album`) but kept out of the clinic voice trend, because free talk is not comparable with the animal-names task. | Open |
| 57 | B3 | The microphone is read with ScriptProcessorNode (old, but works everywhere and needs no extra file to cache offline). It moves to an AudioWorklet if it ever causes glitches. | Open |
| 58 | B4 | Alerts are computed by `engine/triage` (thresholds in `config.ts`, with a clinician sign-off comment) for the seed, after every session, and whenever the demo date changes. An alert the ASHA has visited is never reopened by a later run; an open alert whose rule no longer holds is removed. | Open |
| 59 | B5 | NOT TESTED WITH A REAL CAMERA OR A REAL PERSON. Chrome's fake camera shows a test pattern, so the pose model ran (loaded from /models/, offline) but never saw a person; the skeleton overlay and the left/right check against a live body are untested. Left/right correctness rests on MediaPipe naming landmarks for the person's own body in the unmirrored image (the preview alone is mirrored) and on the unit tests with synthetic landmarks. | Open |
| 60 | B5 | The touch rules add one condition to section 9.4: the hand must be nearer the named target than the same point on the other side. Ears are only about 0.35 shoulder-widths apart, so "within 0.6 shoulder-widths" alone would accept the wrong ear. | Open |
| 61 | B5 | "Show your right foot" needs both ankles in view; on a tablet propped on a table the feet are often out of frame, and then the helper buttons answer. | Open |
| 62 | B5 | The pose runtime (11 MB) and model (6 MB) are precached, so the first install is now 127 files, 50.8 MB. Only the SIMD build of the runtime is bundled (every current Chrome on Android supports it). | Open |
