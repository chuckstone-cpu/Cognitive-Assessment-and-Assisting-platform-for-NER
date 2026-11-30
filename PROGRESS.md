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
| 8 | A2, A3 | Strings not in the pack doc, English only, Assamese `TODO-AS` (all in `app/src/pack/assam/stringsExtra.ts`): ui.step, ui.close, ui.demo, ui.demoConsole, ui.photoCredits, ui.photoCredits.intro, .picture, .author, .licence, .source, .noAuthor, .open, ui.placeholder, ui.notFound, ui.backToStart, g.album.title, a.detail.title, c.record.title., plus for the patient area (A5): p.partOfDay.morning, .midday, .evening, teach.speaker, teach.picture, teach.button, teach.again, p.stopToday, g5.intro. **These show in English inside the patient area until a native speaker writes them.** The ASHA's full name in Assamese is also TODO-AS (pack people.ts). | Open |
| 9 | A2 | `Button md` is 48px high (01_BUILD_SPEC 6.3) but the family and ASHA areas need 56px targets (04 section 12). To settle before A13. | Open |
| 10 | A3 | The manifest has no author for `market` (CC BY 2.0, which requires attribution). The credits dialog says "Not recorded in the manifest". The author needs to be read from https://commons.wikimedia.org/wiki/File:Assamveggie.jpg and added to the manifest by the human. | Open |
| 11 | A3 | `speak()` is built but no voice was heard: the test browser has no voices, so every prompt fell back to silence. To be checked on the target tablet and in desktop Chrome. Chrome also refuses speech until the first touch on a page, so the on-arrival prompt of the very first screen may be silent. | Open |
| 12 | A3 | The Family card opens onboarding every time, because there is no consent record until A13. | Open |
| 13 | A5 | The spec says to speak `p.greeting.audio` and `p.finished.audio`; those keys are not in the pack, so the screens speak `p.greeting` and `p.finished.title`. Recordings (task C4) can use these keys. | Open |
| 14 | A5 | Only Joymoti has a guardian (the spec names one). The family screen for the other patients shows the phone picture without a name, and the ASHA detail (A15) will have no guardian phone for them. | Open |
| 15 | A5 | The sound check on first run (rule A7: "could they hear it?", louder / fine) is not built. | Open |
| 16 | A6 | The hard band of the memory game (six things, twelve tiles) is not offered: the pack has no six-item lists. | Open |
| 17 | A6 | At 1024x600 the eight recall tiles are shown as two pages of four (the S2 layout from rule P6), because two rows cannot fit between the fixed top and bottom bars. Needs the human's OK. | Open |
| 18 | A6 | In English mode, long picture labels (for example "Tamul paan (areca nut and betel leaf)") wrap to several lines and may not fit the patient tiles. The audit runs in Assamese only. | Open |
| 19 | A6 | The easy-band distractor pairs (S2 with S4, S3 with S5, and so on) are my choice; the pack doc gives only the S1 with S6 example. | Open |
