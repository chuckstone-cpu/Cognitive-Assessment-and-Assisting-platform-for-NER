# Xoworoni (সোঁৱৰণী): SIH26003 prototype, Assam pack

This folder holds the build instructions for a coding agent. Nothing is built yet.

## What is in this folder

| Path | What it is | Who reads it |
|---|---|---|
| `EXPlanation paper for the sih.pdf` | The submitted plan. It is the base idea. | Human |
| `docs/RESEARCH_NOTES.md` | SIH, the problem statement, Assam research, what other teams built, sources, open risks | Human (pitch prep) |
| `docs/01_BUILD_SPEC.md` | Rules of work, scope, tech stack, design system, every screen | Agent |
| `docs/02_ASSAM_PACK.md` | All Assam content: colours, words, item sets, game content, image rules | Agent |
| `docs/04_ELDERLY_UI_GUIDELINES.md` | Binding UI rules for elderly users: numbered rules, a checklist, an automated audit | Agent |
| `docs/03_TASKS.md` | The task list. One task at a time, each with acceptance checks and a report | Agent |
| `content/packs/assam/assets-manifest.json` | 90 real photographs, each one looked at and matched to its label | Agent |
| `tools/fetch-assets.mjs` | Downloads the 90 photographs. Tested, works. | Agent |

## Prompt to give the coding agent

Paste this as the first message:

```text
Read START_HERE.md, then docs/01_BUILD_SPEC.md, docs/02_ASSAM_PACK.md, docs/04_ELDERLY_UI_GUIDELINES.md and docs/03_TASKS.md in full before writing any code.
Follow the working rules in section 1 of 01_BUILD_SPEC.md exactly.
Every screen in the patient area must pass the checklist and the automated audit in 04_ELDERLY_UI_GUIDELINES.md.
Start with task A0. Do one task, post the report in the required format, then stop and wait for me to reply "next".
```

To continue after each report, reply `next`. To fix something, describe it; the agent fixes it, re-reports the same task, and waits again.

## Order of work

1. Phase A: everything you can see (images, design system, all screens with seeded demo data). The demo is showable at the end of Phase A.
2. Phase B: the engines behind the screens (adaptive testing, RUDAS scoring, voice biomarkers, camera pose, triage).
3. Phase C: consent ledger, FHIR export, delay-tolerant sync, audio, polish.
4. Phase D: the next state pack (content only, no new code).
