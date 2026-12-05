# Xoworoni demo script (five minutes, offline)

The walkthrough of 01_BUILD_SPEC section 11, with what to click, what to say, and which of the six
commitments (section 2) each step proves. Every step works with the network off; `npm run test:offline`
runs this same walk on the production build and saves numbered screenshots to `reports/C5/`.

## Before you start (not part of the five minutes)

1. On the demo tablet, open the app once with the network on, so the service worker caches everything
   (about 51 MB: the app, the fonts, all 90 pictures and the pose model).
2. Open `/dev/console`. Press **Seed demo data (5 patients, 90 days)**. Leave the clock on "Real clock".
   Check the voice line says which voice `speak()` uses (a SIMULATED chip shows when it is not Assamese).
3. In the console, choose the current patient **Joymoti Bora**. If the room has no microphone you trust,
   switch on **Animal names: simulate**.
4. Turn the network off (aeroplane mode). The OFFLINE chip appears in every header.

The presenter speaks; the person holding the tablet clicks. Times are cumulative.

## 1. Role picker (0:00 to 0:20)

- **Click:** the language toggle to **English**, then back to **অসমীয়া**.
- **Say:** "One app, four people: the older adult, their family, the ASHA worker and the health centre.
  Assamese first, English one touch away. Everything Assam-specific lives in one state pack; another state
  is a new pack, not a new app."
- **Proves:** commitment 2 (culturally grounded content, a state pack).

## 2. Family: onboarding and consent (0:20 to 1:10)

- **Click:** **Family** → the five steps: who you are; the person you care for (press **Create ABHA number**:
  note the SIMULATED chip); what the app does (four rows, each with a Listen button); the consent switches;
  sign with a finger and **Agree**.
- **Say:** "Consent is granular and given by the guardian: games, voice, camera, sharing, research, each with
  a reason in plain words. No Aadhaar is collected. The ABHA number is mocked: no call to the NHA."
- **Proves:** commitment 5 (guardian consent under the DPDP Act and MHCA, ABHA).

## 3. Patient: six games, finish, album (1:10 to 2:50)

- **Click:** **Elder (patient tablet)** → the big red button on the home screen. Play through: market bundle (learn), body
  game (touch the figure's knee), drum beat, loom pattern (Done), take care (two safe choices), market bundle
  (recall), animal names (counts by voice, or "+1" in the helper strip). On the finish screen go **Home**, then
  **Memory album**, open one picture.
- **Say:** "Seven steps in the RUDAS order, one per domain, a score out of 30 adjusted for schooling. One thing
  per screen, everything spoken, no right or wrong shown. Behind the scenes, three-parameter IRT picks each
  practice item from the person's current ability, and the next session starts from that estimate. In the
  animal game the microphone measures pitch, jitter, shimmer and pauses; nothing is transcribed and no audio
  is stored. The album is calm, failure-free looking: no score."
- **Point at:** the helper strip (small, bottom left) and the live level ring and pitch trace in the animal game.
- **Proves:** commitments 1 (IRT and adaptive choice), 2 (six RUDAS domains), 3 (acoustic biomarkers, not
  speech-to-text).

## 4. ASHA: alerts and sync (2:50 to 3:40)

- **Click:** **ASHA worker** → the list shows three alerts only: Rupali (voice changed, urgent, amber), Dhiren (scores
  falling, amber), Bina (low score twice, blue). Open Dhiren: what to do. Then **Sync**: with every signal off
  press **I am at the patient's home: collect** (the bundles slide to the phone), turn on **ASHA phone signal**,
  press **I am at the health centre: deliver**.
  Press **Open a bundle**.
- **Say:** "No dashboard for the ASHA: only the people who need a visit, computed by four rules from the
  data. Abdul has not played for six days, but that goes to his family only. Sync is delay-tolerant: the tablet
  never needs internet. Each session is an AES-256-GCM encrypted FHIR bundle with a SHA-256 seal; the phone
  carries ciphertext it cannot read, and the health centre decrypts it on delivery. Moving between devices is
  simulated here; saving a bundle as a file and loading it back is real, and one changed byte is refused."
- **Proves:** commitments 4 (delay-tolerant sync, ASHA as data mule) and 6 (exception-based triage).

## 5. Clinic: Dhiren Kalita (3:40 to 4:30)

- **Click:** **Health centre** → **Dhiren Kalita**. Overview, then **Domains**, **Voice**, **Record**.
- **Say:** "His ability has fallen steadily for two months: the shaded band is the standard error, the dashed
  line his own baseline. The UNCALIBRATED chip is honest: the IRT maths is real, the item parameters are
  hand-set. Domain scores from the last weekly check, voice trends against his own first two weeks, and the
  record as a FHIR R4 bundle: Patient, Observations, DiagnosticReport and Consent, with local codes only and no
  invented LOINC or SNOMED codes. A screening aid, not a diagnosis."
- **Proves:** commitments 1 (ability curve with error band), 3 (voice trends), 5 (FHIR R4).

## 6. Family consent page (4:30 to 4:50)

- **Click:** **Family** → **Consent** → switch **Voice** off. A new row appears in the ledger. Press **Verify the
  record**: "intact".
- **Say:** "Every change is a new entry chained to the one before with SHA-256. From now on the microphone is
  never asked for. Edit any old entry and Verify shows exactly which row was changed."
- **Proves:** commitment 5 (consent ledger).

## 7. Demo console (4:50 to 5:00)

- **Click:** `/dev/console` → scroll to **What is simulated**.
- **Say:** "Here is exactly what is real and what is simulated: the transport between devices, the ABHA call,
  the Bundle Protocol wire format. Everything else you saw ran on this tablet, offline."
- **Proves:** honesty about the prototype across all six commitments.

## If something goes wrong

- **No voice is heard:** the browser has no Assamese or Bengali voice; every prompt is also on screen. Recorded
  prompts are planned: `npm run audio-list` writes the 196 lines to record, and a dropped-in
  `public/packs/assam/audio/<key>.mp3` plays automatically.
- **The microphone counts badly in a noisy hall:** switch on **Animal names: simulate** in the console, or use
  the helper's "+1".
- **The camera does not see the person:** the helper's "did it" / "did not" always work; the camera is optional.
- **Start again:** `/dev/console` → **Seed demo data**. The same data every time.
