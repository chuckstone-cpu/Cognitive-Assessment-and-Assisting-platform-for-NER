# Research notes (for the team, not the coding agent)

Date: 15 November 2026. Items marked **verify** came from secondary sources and should be checked before they go on a slide.

## 1. The problem statement

- **ID:** SIH26003 (Smart India Hackathon 2026)
- **Title:** AI-Based Cognitive Gaming and Memory Assistance Platform for Elderly Dementia Patients in North Eastern Region (NER)
- **Organisation:** Ministry of Development of North Eastern Region (MDoNER)
- **Category:** Software
- **Theme:** listings disagree. Several catalogues say MedTech / BioTech / HealthTech; some say Space Technology, which looks like a catalogue error. **Verify on sih.gov.in.**
- **What it asks for** (from public catalogues and other teams' quotes; I could not open the official portal text): adaptive gaming and memory-training modules, a voice-enabled multilingual interface, cognitive performance tracking with an analytics dashboard, caregiver monitoring and alerts, offline synchronisation for remote areas, secure patient data management.

How the prototype answers each asked-for feature:

| Asked for | Where it is in the prototype |
|---|---|
| Adaptive gaming and memory training | Six games; next item chosen by IRT from current ability |
| Memory assistance | Memory album (reminiscence), family photo album, daily routine |
| Voice-enabled, multilingual | Spoken Assamese prompts, Assamese/English switch, voice used as a biomarker |
| Performance tracking and analytics | Clinic record: domain scores, ability curve with error band, voice trends |
| Caregiver monitoring and alerts | Family home (plain language), exception-only ASHA alerts |
| Offline sync for remote areas | Offline PWA; encrypted bundles carried by the ASHA worker |
| Secure patient data | Guardian consent ledger, AES-256-GCM bundles, FHIR export, no Aadhaar collected |

## 2. Smart India Hackathon, briefly

A national student hackathon run by the Ministry of Education's Innovation Cell with AICTE. Ministries and companies post problem statements; college teams (normally six students, with at least one woman, **verify for 2026**) are shortlisted through an internal college round and an idea submission, then build during a grand finale. Judges are usually from the sponsoring ministry plus technical evaluators, so for SIH26003 expect MDoNER-side reviewers who care about feasibility in the North East more than about algorithm names.

What tends to score: a prototype that runs in front of them, a clear answer to "does this work in a village with no signal", honesty about what is simulated, and visible local relevance.

## 3. What other teams have published for SIH26003

Public GitHub repositories found (names are theirs):

| Repo | What they show |
|---|---|
| ByteJatin/Smriti | Memory and attention games with tea-garden and festival themes, voice reminders, caregiver dashboard, offline storage |
| gsaanvi/Ningsing_SIH2026 | Static web prototype with two games: a weaving-pattern game (gamosa, Naga shawl, Mizo puan motifs) and a Wangala drum rhythm game; family photo at session start |
| abdu1hafeel/SIH26003_SmritiNER | Tablet web app, four heritage games, adaptive difficulty from response time and errors, wandering geofence alerts, PDF export |
| gopalrajlohiya11-ui/Smriti | WhatsApp companion with reminders and games |
| imaritradas/smaran, Himanshupal15/SMRITI, others | Similar game-plus-dashboard builds |

The common pattern is: culturally themed games, "adaptive difficulty", a caregiver dashboard, an offline claim. Almost everyone mixes motifs from several states in one app.

Where your plan is different, and what to say:

1. **Clinical anchor.** Games are mapped one-to-one to RUDAS, a screening scale built for low-literacy, multicultural use. Others have games; you have a 30-point structure a neurologist recognises.
2. **Voice without speech recognition.** You measure how the person speaks (pitch variability, jitter, shimmer, pauses), so it works in Mising, Bodo, Sadri or Assamese alike. Everyone else depends on ASR that does not exist for most NER languages.
3. **Real offline story.** The ASHA worker physically carries encrypted bundles. Others say "syncs when online".
4. **Consent for people who cannot consent.** Guardian workflow under the DPDP Act and MHCA. Most teams have a login screen.
5. **No dashboard for the ASHA.** Exception-only alerts. This is the opposite of what other teams built and it is the point field workers will agree with.
6. **One state done properly.** Real photographs of Assamese household life, checked one by one, instead of a collage of the North East.

## 4. Recommended changes to the submitted plan

The submitted document is the base. These are adjustments for the prototype and for how you present it.

| # | Submitted plan says | Recommendation | Why |
|---|---|---|---|
| 1 | Written as a critique ("the proposal relies on fragile assumptions") | Present it as your own design choices: "we chose IRT over Elo because..." | The same content lands better as decisions than as an audit |
| 2 | Multidimensional IRT with deep CAT | Prototype: six independent 3PL abilities with EAP estimation and time-weighted credit. Call it "six-domain IRT". | Full MIRT needs calibration data nobody has yet. The simple form is defensible and you can explain every line |
| 3 | Item parameters implied to be known | Label them uncalibrated in the UI and state the calibration plan (pilot with 150 to 200 older adults through a partner clinic) | A judge who knows psychometrics will ask. An honest label beats a bluff |
| 4 | "Digitising RUDAS" | Say "RUDAS-aligned digital tasks". A tap game is not the validated paper test | Validity has to be shown by a study; claim the mapping, not the equivalence |
| 5 | Cut-off 25/30 for 6 years of schooling or less | Keep cut-offs configurable; the original validation used 23 and studies vary (22 to 25). Get a clinician to sign off | Avoids a wrong number being quoted back at you |
| 6 | Accelerometer tremor detection in praxis | Dropped from the prototype; mention as future work | Browser motion-sensor access is unreliable on cheap tablets |
| 7 | TFLite with INT8 quantisation on device | Prototype runs in the browser (no TFLite). Keep the edge-compute slide as the production path; pose runs on MediaPipe's lite model, time-gated | Lets you ship a working demo now; the duty-cycle idea still holds |
| 8 | Bundle Protocol RFC 9171 over BLE / Wi-Fi Direct | Prototype simulates transport and uses real encryption plus file export. Say so | Real BLE needs a native app; pretending otherwise is risky in a live demo |
| 9 | Aadhaar data vault with polymorphic encryption | Collect no Aadhaar at all. ABHA number only | Data minimisation is a stronger DPDP answer than a vault, and removes a whole risk |
| 10 | ABHA creation through the NHA gateway | Mock in the prototype; say sandbox integration is the next step | Sandbox access takes registration time |
| 11 | SMS fallback criticised | Keep one small use: a "no games for 5 days" nudge to the family | Fits in an SMS and needs no smartphone |
| 12 | Families not addressed beyond CBR | Family home shows only plain-language states, no charts | Matches the "do not overburden" logic you apply to ASHAs |

Also check the reference list in the PDF before anyone prints it: several entries are blog or vendor pages, and a few (for example an arXiv id beginning 2608) should be opened to confirm they exist. The DPDP section numbers (s.9 for guardians of persons with disability, s.14 for nomination) are right in spirit; check the wording against the Act and the notified Rules.

## 5. RUDAS in one page

Six items, 30 points: memory (8), visuospatial orientation (5), praxis (2), visuoconstructional drawing (3), judgment (4), language (8). Lower is worse.

| Item | Paper version | Our digital task |
|---|---|---|
| Memory | Learn four grocery items (tea, cooking oil, eggs, soap); recall after the other items; 2 points each | "Market bundle": four photographs, recalled later from a grid of eight |
| Visuospatial orientation | Eight body commands, own body and the examiner's; first five correct | "Body game": own-body commands by camera or helper; examiner's-body commands by tapping a figure facing you |
| Praxis | Alternate fist and palm with both hands for about 10 seconds; 0 to 2 | "Drum beat": alternate two drum pads for 10 seconds; scored on alternation and rhythm |
| Drawing | Copy a cube; 3 yes/no criteria | "Loom pattern": copy a cube on a dot grid; same 3 criteria |
| Judgment | Crossing a busy road with no crossing; 2 points for looking for traffic, 2 for another safety idea, 1 each if prompted | "Take care": the same road question with picture choices and one prompt |
| Language | Name animals for one minute; up to 8 | "Animal names": one minute; counted by speech bursts or by the helper, no transcription |

Original validation (Storey et al., 2004): cut point 23, sensitivity 89%, specificity 98%. Later studies in low-education groups report cut-offs between 22 and 25. The tool is free to use with attribution.

## 6. Assam facts for the pitch

- Dementia prevalence in Indians aged 60+ is about 7.4% (LASI-DAD), roughly 8.8 million people; higher in rural and non-literate groups. The same study puts Assam at about 8%. **Verify the Assam figure in the paper's state table.**
- A community study in Guwahati reported mild cognitive impairment in about 22% of older adults. **Verify.**
- Assam: about 35.7 million people; literacy 72.2% at the 2011 census (elderly literacy is lower).
- Connectivity: the submitted plan cites over 1,800 NER villages without mobile coverage. Majuli, the chars of the Brahmaputra and the hill districts are your concrete examples.
- Floods every monsoon cut roads and power; this is why "offline first" is a requirement here, not a nice-to-have.
- Assamese and Bodo are being added to Bhashini (Assam signed an MoU in November 2025 according to press reports). Tea-garden communities often speak Sadri; Mising, Karbi, Dimasa and others have little or no speech technology. This is your argument for acoustic biomarkers.
- Possible partners to name: ARDSI Guwahati chapter; LGBRIMH, Tezpur; Gauhati Medical College geriatric and neurology units; the state NPHCE cell. **Do not claim a partnership you do not have; say "we would approach".**

## 7. Questions a judge may ask

| Question | Short answer |
|---|---|
| Is this a diagnosis? | No. A screening aid that tells the health centre whom to see sooner. Every score screen says so. |
| How do you know the scores mean anything? | The structure follows RUDAS. The numbers are uncalibrated until a pilot; the app labels them that way. |
| What if the person cannot read or use a tablet? | Nothing needs reading. Everything is spoken, pictures are large, a family member can help, and the helper buttons exist. |
| No internet at all? | The app never needs it. The ASHA worker carries encrypted bundles on her phone to the health centre. |
| Why not just use speech recognition? | It does not exist for most NER languages and fails on slurred speech. We measure the voice itself. |
| Who consents? | A family guardian or nominated representative, with separate switches for voice, camera, sharing and research, all recorded in a tamper-evident ledger and reversible. |
| Does this add work for ASHAs? | It removes it. She sees only people who crossed a threshold, usually a handful. |
| What is real and what is simulated? | Open the demo console: there is a list. |
| How do you add Meghalaya or Mizoram? | A content pack: pictures, words, scenarios, colours. No code change. |

## 8. About the pictures

- 90 photographs from Wikimedia Commons, each opened and compared with its label on 15 November 2026. The first search pass returned wrong matches (for example a Japanese farm tool for "dheki"); those were removed. This is the failure the manifest is designed to prevent.
- Licences: 62 CC BY-SA 4.0, 9 CC BY-SA 3.0, 6 CC BY 4.0, 3 CC BY 2.0, 1 CC BY 3.0, 1 CC BY-SA 2.0, 4 public domain, 4 CC0. All allow use with credit; the app has a credits dialog and `ATTRIBUTION.md`.
- A few pictures were taken outside Assam but show the same object (bananas, pumpkins, a hand pump, a level-crossing sign, a pariah dog, a house crow). They are generic items; the culturally specific ones are all from Assam.
- Weak ones to replace with your own photos when you can: cat, cow, ferry, jackfruit, torch, highway. Missing entirely: mustard-oil bottle, plough, umbrella, spectacles, medicine strip, walking stick, mosquito net, phone.
- Recognisable people appear in a few scene photos (weaver, tea plucker, grandmother at the hearth, Bihu dancers, children). They are used as scenes of daily life under their free licences, never as a patient's "family".

## 9. Things only the team can do

1. Get a native Assamese speaker to check every string (checklist in `02_ASSAM_PACK.md` section 10).
2. Record or generate the spoken prompts (task C4 produces the script).
3. Photograph the missing everyday objects.
4. Find one clinician willing to look at the cut-offs and the wording of the alerts.
5. Confirm team-size and submission rules for SIH 2026 on the official portal.

## 10. Sources

Problem statement and other teams
- https://github.com/ByteJatin/Smriti
- https://github.com/gsaanvi/Ningsing_SIH2026
- https://github.com/abdu1hafeel/SIH26003_SmritiNER
- https://github.com/gopalrajlohiya11-ui/Smriti
- https://github.com/NoBugNinja/Smart-India-Hackathon-SIH-2026-Problem-Statements
- https://www.blinknbuild.in/Assets/SIH_2026_All_226_Problem_Statements_Master_Catalogue.pdf
- https://sih2026-ps-viewer.vercel.app/

RUDAS
- Scoring sheet: https://www.dementia.org.au/sites/default/files/2023-12/RUDAS-scoring-sheet.pdf
- Overview: https://www.dementia.org.au/professionals/assessment-and-diagnosis-dementia/rowland-universal-dementia-assessment-scale-rudas
- Administration guide: https://metronorth.health.qld.gov.au/tpch/wp-content/uploads/sites/3/2017/09/rudas.pdf
- Summary of validation: https://www.sralab.org/rehabilitation-measures/rowland-universal-dementia-assessment-scale

Dementia in India and Assam
- https://stride-dementia.org/india-situation-report/
- https://medicaldialogues.in/neurology-neurosurgery/news/present-status-and-future-risk-of-rising-dementia-cases-in-india-cause-of-concern-107645
- https://sentinelassam.com/more-news/editorial/the-dementia-crisis-606169
- https://www.niti.gov.in/sites/default/files/2025-03/Summary-Report-Assam.pdf
- https://iipsindia.ac.in/sites/default/files/LASI_India_Executive_Summary_0.pdf

Language technology
- https://www.sentinelassam.com/cities/guwahati-city/guwahati-bhashini-brings-assamese-other-languages-into-ai-network
- https://sites.google.com/view/stnel

Assamese cultural objects
- https://assam.gov.in/node/391
- https://www.civilsdaily.com/news/jaapi-xorai-and-gamosa-in-assam/
- Wikimedia Commons (every image's page is linked in `assets-manifest.json`)
