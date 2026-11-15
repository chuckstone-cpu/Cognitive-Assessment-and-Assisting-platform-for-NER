# Progress

One line per task. Statuses: DONE, DONE WITH GAPS, BLOCKED.

| Task | Name | Status | Date | Screenshots |
|---|---|---|---|---|
| A0 | Project setup | DONE | 2026-11-15 | [reports/A0/](reports/A0/) |
| A1 | Pictures: download and review gallery (GATE) | DONE | 2026-11-15 | [reports/A1/](reports/A1/) |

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
