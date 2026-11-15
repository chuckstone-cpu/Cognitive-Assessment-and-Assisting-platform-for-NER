# 02. Assam pack

Everything state-specific for the first pack. Code reads this content through `usePack()`; nothing here is hard-coded in feature code.

Translate this document into `app/src/pack/assam/` as typed data files: `index.ts`, `strings.ts`, `sets.ts`, `scenarios.ts`, `albums.ts`, `lessons.ts`. The asset list is imported from `content/packs/assam/assets-manifest.json`.

---

## 1. Why Assam first

- Largest population in the North East (about 35.7 million) and the largest number of older adults with dementia among the eight states.
- Assamese is on Bhashini and has open speech resources, so recorded prompts are achievable later.
- ARDSI has a Guwahati chapter, a real referral end point for the demo story.
- It has the hard cases the plan talks about: river islands and chars with no signal, annual floods, tea-garden communities, many mother tongues under one state language.
- Wikimedia Commons has enough freely licensed, good photographs of Assamese daily life to build honest picture content.

## 2. Ground rules for cultural content

Do:
- Show ordinary village and household life: the dheki, the loom, the pond, the paddy field, the namghar, the kitchen. Older adults recognise what they used for fifty years, not tourist sights.
- Use the Assamese word as the main label. Romanised and English are secondary.
- Keep Assam's communities in mind: the seed patients include Assamese, Mising, Bengali-origin Muslim and tea-garden community names. Food and festival content stays general (rice, fish, tea, Bihu) so nobody is excluded.
- Use the gamosa motif with respect: as a border and as an object of honour. Never as a floor, a button background, or something to wipe or step on in an illustration.

Do not:
- Mix in content from other states (no Naga shawls, no Manipuri dance, no Meghalaya root bridges). Those belong to their own packs.
- Use religious imagery as decoration or as game tokens. Temples, the namghar and the satra appear only in the "places" album as places people remember.
- Use pictures of identifiable private people as stand-ins for a patient's family. Family photos come only from the guardian.
- Draw cartoon versions of cultural objects. Use the photographs.

Facts the agent may rely on (do not add others):
- Three Bihus: Bohag or Rongali Bihu (mid-April, new year, dance and husori), Kati or Kongali Bihu (mid-October, lamps), Magh or Bhogali Bihu (mid-January, harvest feast, the meji bonfire).
- Gamosa: white cotton cloth with red woven borders; given as a mark of respect.
- Xorai: bell-metal offering tray on a stand; bell-metal work is centred on Sarthebari.
- Japi: bamboo and palm-leaf sun hat; decorated ones are for honour and display.
- Tamul-paan (areca nut and betel leaf) is offered to guests.
- State animal: one-horned rhinoceros. State bird: white-winged duck (deo hah). State flower: kopou phul (foxtail orchid).
- Majuli is a river island in the Brahmaputra known for satras and mask-making.

---

## 3. Strings

Format: key, Assamese, English. `{name}` is a placeholder.

**Status of the Assamese: drafted by a non-native speaker. Every string must be checked by a native Assamese speaker before the demo.** Keep them in one file so the check is easy. Do not "improve" them.

### 3.1 App and roles

| Key | Assamese | English |
|---|---|---|
| `app.name` | সোঁৱৰণী | Xoworoni |
| `app.tagline` | মনত ৰখাৰ সংগী | A companion for remembering |
| `app.disclaimer` | এইটো এটা প্ৰ'ট'টাইপ। ই ৰোগ নিৰ্ণয় নকৰে। | Prototype for SIH26003. A screening aid, not a medical diagnosis. |
| `role.patient` | জ্যেষ্ঠজন | Elder (patient tablet) |
| `role.patient.sub` | দৈনিক খেল আৰু স্মৃতিৰ এলবাম | Daily games and memory album |
| `role.guardian` | পৰিয়াল | Family |
| `role.guardian.sub` | সন্মতি, যত্নৰ পাঠ, ফটো | Consent, care lessons, photos |
| `role.asha` | আশা কৰ্মী | ASHA worker |
| `role.asha.sub` | কেৱল জৰুৰী সতৰ্কবাণী | Only the alerts that matter |
| `role.clinic` | স্বাস্থ্য কেন্দ্ৰ | Health centre |
| `role.clinic.sub` | ৰোগীৰ তথ্য আৰু ধাৰা | Patient records and trends |
| `lang.as` | অসমীয়া | Assamese |
| `lang.en` | English | English |

### 3.2 Common

| Key | Assamese | English |
|---|---|---|
| `common.ready` | আৰম্ভ কৰোঁ | Let's start |
| `common.next` | আগবাঢ়ক | Next |
| `common.done` | হ'ল | Done |
| `common.again` | আকৌ দেখুৱাওক | Show again |
| `common.back` | উভতি যাওক | Back |
| `common.continue` | আগবাঢ়ক | Continue |
| `common.thanks` | ধন্যবাদ | Thank you |
| `common.verygood` | বৰ ভাল | Very good |
| `common.listen` | শুনক | Listen |
| `common.home` | ঘৰ | Home |
| `common.rest` | অলপ জিৰণি লওক | Take a little rest |
| `common.yes` | হয় | Yes |
| `common.no` | নহয় | No |

### 3.3 Patient area

| Key | Assamese | English |
|---|---|---|
| `p.greeting` | নমস্কাৰ, {name} | Namaskar, {name} |
| `p.start` | খেল আৰম্ভ কৰক | Start today's games |
| `p.album` | স্মৃতিৰ এলবাম | Memory album |
| `p.family` | পৰিয়ালক মাতক | Call family |
| `p.done.today` | আজিৰ খেল শেষ | Today's games are done |
| `p.finished.title` | বৰ ভাল! আজিৰ খেল শেষ হ'ল | Very good! Today's games are finished |
| `p.finished.body` | কাইলৈ আকৌ খেলিম | We will play again tomorrow |
| `album.prompt.remember` | এইটো দেখি কি মনত পৰে? | What does this remind you of? |
| `album.prompt.tell` | ইয়াৰ বিষয়ে অলপ কওকচোন | Tell me a little about this |
| `album.home` | ঘৰ-গাঁও | Home and village |
| `album.bihu` | বিহু | Bihu |
| `album.food` | খোৱা-বোৱা | Food |
| `album.places` | ঠাই | Places |
| `album.family` | মোৰ পৰিয়াল | My family |

### 3.4 Games

| Key | Assamese | English |
|---|---|---|
| `g1.title` | বজাৰৰ টোপোলা | The market bundle |
| `g1.learn` | আমি বজাৰলৈ যাম। এই চাৰিটা বস্তু মনত ৰাখক। | We are going to the market. Remember these four things. |
| `g1.tapEach` | প্ৰতিটো বস্তু এবাৰ চুওক | Touch each thing once |
| `g1.recall` | আমি বজাৰ পালোঁ। কি কি কিনিব লাগিছিল? | We are at the market. What did we need to buy? |
| `g2.title` | দেহৰ খেল | The body game |
| `g2.intro` | মই যি কওঁ, সেইটো দেখুৱাওক | Show me what I say |
| `body.cmd.rightFoot` | আপোনাৰ সোঁ ভৰি দেখুৱাওক | Show me your right foot |
| `body.cmd.leftHand` | আপোনাৰ বাওঁ হাত দেখুৱাওক | Show me your left hand |
| `body.cmd.rightHandLeftShoulder` | সোঁ হাতেৰে বাওঁ কান্ধ চুওক | With your right hand, touch your left shoulder |
| `body.cmd.leftHandRightEar` | বাওঁ হাতেৰে সোঁ কাণ চুওক | With your left hand, touch your right ear |
| `body.cmd.figLeftKnee` | এই মানুহজনৰ বাওঁ আঁঠু চুওক | Touch this person's left knee |
| `body.cmd.figRightElbow` | এই মানুহজনৰ সোঁ কিলাকুটি চুওক | Touch this person's right elbow |
| `body.cmd.figLeftEye` | এই মানুহজনৰ বাওঁ চকু চুওক | Touch this person's left eye |
| `body.cmd.figLeftFoot` | এই মানুহজনৰ বাওঁ ভৰি চুওক | Touch this person's left foot |
| `body.did` | কৰিলে | Did it |
| `body.didnot` | নকৰিলে | Did not |
| `g3.title` | ঢোলৰ তাল | The drum beat |
| `g3.watch` | প্ৰথমে চাওক | First, watch |
| `g3.play` | এতিয়া মোৰ দৰে দুয়োটা ঢোল পাল পাতি বজাওক | Now beat both drums in turn, like me |
| `g4.title` | তাঁতৰ নক্সা | The loom pattern |
| `g4.instr` | এই নক্সাটো চাই একেদৰে আঁকক | Look at this pattern and draw the same |
| `g5.title` | সাৱধান | Take care |
| `judg.anythingElse` | আৰু কিবা কৰিবনে? | Is there anything else you would do? |
| `g6.title` | জন্তুৰ নাম | Animal names |
| `g6.instr` | যিমান পাৰে সিমান জন্তুৰ নাম কওক | Say the names of as many animals as you can |

### 3.5 Guardian, ASHA, clinic, sync

The patient area must be fully Assamese. For the other three areas, the strings below are provided; any further string is written in English with the Assamese value `"TODO-AS"` and reported as a gap.

| Key | Assamese | English |
|---|---|---|
| `consent.title` | সন্মতি | Consent |
| `consent.why` | আপোনাৰ প্ৰিয়জনে নিজে সন্মতি দিব নোৱাৰিব পাৰে। সেয়ে আইন অনুসৰি আপুনি তেওঁৰ হৈ সন্মতি দিব পাৰে। | Your family member may not be able to give consent themselves. The law allows you to give it on their behalf. |
| `consent.games` | খেলৰ ফলাফল এই টেবলেটত ৰখা | Game results stored on this tablet |
| `consent.voice` | মাতৰ জোখ (কেৱল সংখ্যা, ৰেকৰ্ডিং নহয়) | Voice measurements (numbers only, no recordings) |
| `consent.camera` | কেমেৰাৰে হাতৰ লৰচৰ চোৱা (একো জমা নহয়) | Camera movement check (nothing is stored) |
| `consent.share` | স্বাস্থ্য কেন্দ্ৰলৈ সাৰাংশ পঠোৱা | Share a summary with the health centre |
| `consent.research` | গৱেষণাৰ বাবে নামবিহীন তথ্য ব্যৱহাৰ | Use anonymised data for research |
| `consent.noAadhaar` | আধাৰ নম্বৰ লোৱা নহয় | No Aadhaar number is collected |
| `consent.confirm` | মই সন্মতি দিলোঁ | I give consent |
| `g.week.title` | এই সপ্তাহ | This week |
| `g.state.steady` | আগৰ দৰেই ভালে আছে | Doing as well as before |
| `g.state.watch` | এই সপ্তাহত অলপ লেহেমীয়া। আমি চাই থাকিম। | A little slower than usual this week. We will keep watching. |
| `g.state.referred` | আমি স্বাস্থ্য কেন্দ্ৰক জনাইছোঁ। আশা বাইদেউ আহিব। | We have asked the health centre to take a look. The ASHA worker will visit. |
| `g.learn.title` | যত্নৰ পাঠ | Care lessons |
| `a.sub` | আজি যাক আপোনাৰ প্ৰয়োজন, কেৱল তেওঁলোককহে দেখুওৱা হৈছে | Only people who need you today are shown |
| `a.visit` | চাওক | View |
| `a.done` | দেখা কৰিলোঁ | Visited |
| `a.empty` | আজি কাৰো ওচৰলৈ যাব নালাগে | No one needs a visit today |
| `a.sync` | তথ্য লৈ যাওক | Carry data |
| `sync.collect` | মই ৰোগীৰ ঘৰত আছোঁ: তথ্য লওক | I am at the patient's home: collect |
| `sync.deliver` | মই স্বাস্থ্য কেন্দ্ৰত আছোঁ: তথ্য দিয়ক | I am at the health centre: deliver |
| `c.disclaimer` | ই কেৱল পৰীক্ষাৰ সহায়ক। ৰোগ নিৰ্ণয় নহয়। | Screening aid. Not a diagnosis. |

---

## 4. Pictures

### 4.1 Rules

1. Run `node tools/fetch-assets.mjs`. It downloads 90 files into `app/public/packs/assam/img/` and writes `ATTRIBUTION.md` there. It was tested on 2026-11-15: 90 of 90 downloaded.
2. If a download fails, re-run (it skips files already present). If it still fails, report the id. **Do not replace it with another picture.**
3. Open `/dev/assets` and compare each picture with its `must_show` sentence. Report any that do not match.
4. Use pictures only by `id` through `PackImage`. Use the `focus` value from the manifest for `object-position`.
5. Do not edit pictures (no filters, no background removal, no AI upscaling). Resizing for performance is allowed: generate 480px and 960px wide copies at build time, keep the originals.
6. Six assets carry a `quality_note` (subject small or low resolution): `cat`, `cow`, `ferry`, `jackfruit`, `torch`, `highway`. Use these only at `tile` or `thumb` size, never as a `hero`.
7. `gamosa_pattern` and `mekhela_motif` are **design references only**. Do not show them as content.

### 4.2 Asset ids by category (all in the manifest)

- **object (21):** xorai, japi, gamosa, dheki, jakoi_khaloi, khaloi, kula, duli, dhol_pepa, gogona, taat_xaal, lantern, saki, kettle, torch, radio, muga, soap, majuli_mask, kopou, tubewell
- **food (20):** tea_cup, eggs, jaggery, rice, tamul_paan, betel_leaf, pitha, til_pitha, jolpan, laru, thali, rice_plate, banana, kaji_nemu, bhut_jolokia, pumpkin, gourd, jackfruit, orange, fish
- **animal (17):** rhino, elephant, buffalo, gibbon, golden_langur, tiger, hornbill, wood_duck, cow, goat, duck, hen, dog, cat, monkey, crow, myna
- **place (16):** tea_garden, kamakhya, majuli_satra, rang_ghar, sivadol, namghar, brahmaputra, boat_sunset, ferry, paddy_gold, paddy_green, village_house, mud_house, chang_ghar, market, pond
- **scene (5):** jakoi_fishing, weaving, bell_metal, tea_plucking, bicycle_load
- **festival (3):** bihu_dance, bihu_children, meji
- **hazard (6):** bamboo_bridge, flood_home, hearth, elephants_crossing, level_crossing, highway
- **pattern (2, reference only):** gamosa_pattern, mekhela_motif

### 4.3 Known gaps (no good free photograph was found)

Use an `IconTile` with the lucide icon given, and keep these on the "Open gaps" list in `PROGRESS.md` so the team can photograph them later.

| Wanted | Assamese | lucide icon |
|---|---|---|
| Mustard oil bottle | মিঠাতেল | `Droplet` |
| Wooden plough | নাঙল | `Tractor` |
| Umbrella | ছাতি | `Umbrella` |
| Spectacles | চশমা | `Glasses` |
| Medicine strip | দৰব | `Pill` |
| Walking stick | লাখুটি | `Accessibility` |
| Mosquito net | আঠুৱা | `BedDouble` |
| Mobile phone | ম'বাইল | `Smartphone` |

If the team supplies its own photographs: square, at least 1000 px, one object, plain cloth or mud-floor background, daylight, no brand names. Add them to the manifest with `license: "Team photo"`.

---

## 5. Memory item sets (game 1)

Each set: four targets, four same-category distractors. Rotate sets by week so the same list is not repeated within four weeks.

| Set | Theme | Targets | Distractors |
|---|---|---|---|
| S1 | Market (the scored weekly-check set) | tea_cup, eggs, soap, jaggery | rice, banana, fish, orange |
| S2 | Bihu at home | tamul_paan, pitha, gamosa, japi | xorai, laru, dhol_pepa, kopou |
| S3 | Kitchen garden | banana, kaji_nemu, bhut_jolokia, pumpkin | gourd, jackfruit, orange, betel_leaf |
| S4 | Animals at home | duck, goat, cow, hen | dog, cat, crow, myna |
| S5 | Household tools | dheki, kula, khaloi, lantern | duli, jakoi_khaloi, taat_xaal, saki |
| S6 | Forest animals | rhino, elephant, tiger, buffalo | gibbon, golden_langur, hornbill, monkey |

Note for the clinic tooltip: the validated RUDAS list is tea, cooking oil, eggs, soap. S1 keeps three of the four and uses jaggery in place of cooking oil until a clean photograph of a mustard-oil bottle is available. S2 to S6 are practice sets.

Easy band: targets from one set, distractors from a different category set (for example S1 targets with S6 distractors). Medium band: the table as written.

---

## 6. Judgment scenarios (game 5)

Each scenario: a photograph, a spoken question, up to four options. `kind`: `key` (the main safe action), `extra` (an additional safe action), `unsafe`. Options are shown as icon tiles in shuffled order.

**J1. Road (the scored scenario). Photo: `highway`.**
Question: এই ডাঙৰ ৰাস্তাটো পাৰ হ'ব লাগে। আপুনি কি কৰিব? / You need to cross this busy road. What will you do?

| Option (Assamese) | English | kind | icon |
|---|---|---|---|
| দুয়োফালে গাড়ী চাম | Look both ways for vehicles | key | `Eye` |
| গাড়ী নথকালৈ ৰ'ম | Wait until there are no vehicles | extra | `Hourglass` |
| কাৰোবাৰ সহায় ল'ম | Ask someone to help me | extra | `Users` |
| দৌৰি পাৰ হ'ম | Run across | unsafe | `Zap` |

**J2. Wild elephants. Photo: `elephants_crossing`.**
Question: ৰাস্তাত বনৰীয়া হাতী ওলাইছে। আপুনি কি কৰিব? / Wild elephants are on the road. What will you do?

| Option | English | kind | icon |
|---|---|---|---|
| দূৰত ৰৈ থাকিম | Stay far away and wait | key | `Hand` |
| আন মানুহক জনাম | Tell other people | extra | `Megaphone` |
| ওচৰলৈ গৈ চাম | Go closer to look | unsafe | `Footprints` |
| শিল দলিয়াম | Throw stones | unsafe | `Mountain` |

**J3. Bamboo bridge. Photo: `bamboo_bridge`.**
Question: এই বাঁহৰ সাঁকোখন পাৰ হ'ব লাগে। আপুনি কি কৰিব? / You need to cross this bamboo bridge. What will you do?

| Option | English | kind | icon |
|---|---|---|---|
| লাহে লাহে খোজ দিম | Walk slowly | key | `Footprints` |
| বাঁহত ধৰি যাম | Hold the rail | extra | `Grab` |
| দৌৰি যাম | Run | unsafe | `Zap` |
| গধুৰ বোজা লৈ অকলে যাম | Go alone with a heavy load | unsafe | `Package` |

**J4. Flood. Photo: `flood_home`.**
Question: ঘৰৰ চাৰিওফালে বানপানী। আপুনি কি কৰিব? / There is flood water all around the house. What will you do?

| Option | English | kind | icon |
|---|---|---|---|
| ওখ ঠাইত থাকিম | Stay on high ground | key | `ArrowUpFromLine` |
| পৰিয়ালক মাতিম | Call my family | extra | `Phone` |
| পানীত নামি খোজ কাঢ়ি যাম | Walk through the water | unsafe | `Waves` |
| বানপানী খাম | Drink the flood water | unsafe | `GlassWater` |

**J5. Kitchen fire. Photo: `hearth`.**
Question: চৌকাত জুই জ্বলি আছে, আপুনি বাহিৰলৈ যাব। কি কৰিব? / The hearth is burning and you are going out. What will you do?

| Option | English | kind | icon |
|---|---|---|---|
| জুই নুমাই যাম | Put the fire out first | key | `FlameKindling` |
| কাৰোবাক চাবলৈ ক'ম | Ask someone to watch it | extra | `Users` |
| এনেয়ে এৰি যাম | Just leave it | unsafe | `DoorOpen` |
| জুইৰ ওচৰত কাপোৰ থৈ যাম | Leave cloth near the fire | unsafe | `Shirt` |

**J6. Lantern at night. Photo: `lantern`.**
Question: ৰাতি লেমটো জ্বলি আছে, শুবৰ সময় হ'ল। কি কৰিব? / The lantern is lit and it is time to sleep. What will you do?

| Option | English | kind | icon |
|---|---|---|---|
| লেম নুমাই শুম | Put it out before sleeping | key | `Moon` |
| আঠুৱাৰ পৰা আঁতৰাই থম | Keep it away from the mosquito net | extra | `MoveHorizontal` |
| বিচনাৰ ওচৰত জ্বলাই থম | Leave it burning next to the bed | unsafe | `BedDouble` |

**J7. Level crossing. Photo: `level_crossing`.**
Question: ৰেল গেট বন্ধ হৈ আছে। আপুনি কি কৰিব? / The railway gate is closed. What will you do?

| Option | English | kind | icon |
|---|---|---|---|
| গেট খোলালৈ ৰ'ম | Wait until the gate opens | key | `Hourglass` |
| ৰেল আহিছে নে নাই চাম | Look for the train | extra | `Eye` |
| গেটৰ তলেদি পাৰ হ'ম | Go under the gate | unsafe | `ArrowDownToLine` |

**J8. Drinking water. Photo: `pond`.**
Question: পিয়াহ লাগিছে। ওচৰত পুখুৰী আছে। কি কৰিব? / You are thirsty and there is a pond nearby. What will you do?

| Option | English | kind | icon |
|---|---|---|---|
| পানী উতলাই খাম | Boil the water first | key | `CookingPot` |
| দমকলৰ পানী খাম | Drink from the hand pump instead | extra | `Droplets` |
| পুখুৰীৰ পানী পোনে পোনে খাম | Drink straight from the pond | unsafe | `GlassWater` |

If a lucide icon name does not exist in the installed version, pick the nearest one and list the change in the report.

---

## 7. Albums (memory album)

| Album key | Cover | Pictures in order |
|---|---|---|
| `album.home` | village_house | village_house, mud_house, chang_ghar, dheki, taat_xaal, weaving, jakoi_fishing, hearth, pond, paddy_green, goat, bicycle_load |
| `album.bihu` | bihu_dance | bihu_dance, bihu_children, meji, dhol_pepa, japi, gamosa, pitha, til_pitha |
| `album.food` | jolpan | tea_cup, jolpan, thali, laru, tamul_paan, fish, kaji_nemu, rice_plate |
| `album.places` | brahmaputra | tea_garden, tea_plucking, brahmaputra, boat_sunset, ferry, paddy_gold, market, namghar, kamakhya, majuli_satra, majuli_mask, rang_ghar, sivadol |
| `album.family` | (first family photo) | guardian's uploads only |

Prompts under each picture alternate between `album.prompt.remember` and `album.prompt.tell`.

---

## 8. Care lessons for the family (CBR)

Eight lessons. Titles are given in both languages. Step text is given in English; the Assamese step text is `"TODO-AS"` until a native speaker writes it (list as a gap; do not machine-translate). Each lesson ends with one "Try this today" line.

| # | Title (Assamese) | Title (English) | Picture |
|---|---|---|---|
| L1 | পাহৰি যোৱা ৰোগ কি? | What is memory loss? | `IconTile` `Brain` |
| L2 | শান্তভাৱে কথা কওক | Talking calmly | `tea_cup` |
| L3 | সন্ধিয়াৰ অস্থিৰতা | Restlessness at dusk | `boat_sunset` |
| L4 | ঘৰখন নিৰাপদ কৰক | Making the home safe | `hearth` |
| L5 | দিনটোৰ নিয়ম | A steady daily routine | `paddy_green` |
| L6 | খোৱা আৰু পানী | Food and water | `rice_plate` |
| L7 | বাট হেৰুৱালে | If they lose their way | `village_house` |
| L8 | নিজৰ যত্ন আৰু কেতিয়া আশাক মাতিব | Your own rest, and when to call the ASHA | `IconTile` `HeartHandshake` |

**L1. What is memory loss?**
1. It is an illness of the brain. It is not madness and it is not a punishment.
2. It is more than ordinary forgetting with age: the person may forget recent things, repeat questions, or get lost in familiar places.
3. They are not doing it on purpose. Scolding does not help.
4. Care at home, routine and kindness make daily life easier.
Try today: sit together for ten minutes and look at one album.

**L2. Talking calmly**
1. Come from the front, say their name, and smile.
2. Say one short thing at a time. Wait for the answer.
3. Do not argue about facts. Agree with the feeling and change the subject gently.
4. Use touch and objects: show the cup when you offer tea.
Try today: ask one question that has no wrong answer, such as "Which do you like, red tea or milk tea?"

**L3. Restlessness at dusk**
1. Many people become anxious or want to "go home" as evening falls.
2. Light the lamps before it gets dark. Keep the house calm and the radio low.
3. Offer tea or a small snack and a simple task, like folding a gamosa.
4. If they insist on leaving, walk with them a little and come back together.
Try today: light the lamp half an hour earlier than usual.

**L4. Making the home safe**
1. Never leave the hearth burning with nobody watching. Keep cloth and firewood away from the flame.
2. Keep the lantern and kerosene away from the bed and the mosquito net.
3. Keep the path to the latrine and the pond clear and lit at night. Put a bamboo rail where the ground slopes.
4. Keep dao, sickle, pesticide and medicines out of reach.
Try today: walk the way from the bed to the latrine at night and remove one thing they could trip on.

**L5. A steady daily routine**
1. Do the same things at the same times: waking, washing, tea, meals, rest.
2. Let them do what they still can, even if it is slow: sorting vegetables, feeding the ducks, winding thread.
3. Play the tablet games at the same time each day, when they are fresh. Morning is usually best.
4. Keep things in the same place.
Try today: choose a fixed time for the games.

**L6. Food and water**
1. They may forget to eat or drink. Offer water or tea every two hours.
2. Give small portions of familiar food. Sit and eat with them.
3. Watch for coughing or choking; give softer food if needed.
4. Weight loss or refusing food for more than two days: tell the ASHA.
Try today: keep a glass of water where they sit.

**L7. If they lose their way**
1. Put a paper with their name, village and a phone number in their pocket.
2. Tell neighbours, the shopkeeper and people at the namghar or mosque, so someone will bring them home.
3. Do not lock them in alone. Walk with them every day so they are less restless.
4. If they are missing, start looking at once near water and the road, and call for help.
Try today: write the paper and put it in their pocket.

**L8. Your own rest, and when to call the ASHA**
1. Caring is hard. Share the work with others in the family. Take a rest every day.
2. Call the ASHA at once for: a sudden change in speech, face or walking; a fall; fever with confusion; not eating or drinking.
3. Tell the ASHA at the next visit about: new anger or fear, not sleeping, getting lost.
4. The app will also tell the ASHA if the games show a change. You do not have to read any charts.
Try today: ask one family member to take over for one hour this week.

---

## 9. ASHA "what to do" steps (alert detail screen)

| Alert | Steps |
|---|---|
| Sustained decline | 1. Visit this week and talk with the family. 2. Ask about falls, medicines, eating, sleep. 3. Refer to the PHC for review; the record has already been sent. |
| Sudden voice change | 1. Visit today or tomorrow. 2. Check for weakness of face or arm, slurred speech, fever. 3. If present, arrange transport to the PHC now. |
| Below cut-off | 1. Inform the family at the next visit. 2. Book the PHC memory check. |

---

## 10. Native-speaker review checklist (for the human)

Before the demo, a native Assamese speaker should check:
1. Every string in section 3 and every option in section 6.
2. The app name সোঁৱৰণী and tagline.
3. Body-part words in section 3.4 (সোঁ / বাওঁ, কান্ধ, কাণ, আঁঠু, কিলাকুটি).
4. The picture labels in the manifest (`label_as`), especially ভোট জলকীয়া, ৰঙালাউ, জাতিলাউ, দেওহাঁহ, দমকল.
5. Whether "জ্যেষ্ঠজন" is the right respectful word for the patient role.
