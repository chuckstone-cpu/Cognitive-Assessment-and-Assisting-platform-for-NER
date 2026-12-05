// Sync bundles on this device (task C3): created at the end of a session when sharing is allowed, carried by the
// ASHA ("collect"), delivered to the health centre ("deliver": decrypted and merged), or moved as a file.
import type { Pack } from "@/pack/types";
import { makeBundle, openBundle, parseBundleFile, type Holder } from "@/sync/bundle";
import { exportKey, importKey, newClinicKey } from "@/sync/crypto";
import { buildFhirBundle } from "@/sync/fhir";
import { demoNow, timeKey } from "./clock";
import { consentEntries, shareAllowed } from "./consent";
import { db } from "./db";
import type { BundleRow } from "./types";

const KEY_SETTING = "clinicKey";
let keyPromise: Promise<CryptoKey> | null = null;

/** The demo clinic key: made on first use and kept in the settings table (section 10.5). */
export function clinicKey(): Promise<CryptoKey> {
  keyPromise ??= (async () => {
    const stored = await db.settings.get(KEY_SETTING);
    if (typeof stored?.value === "string") return importKey(stored.value);
    const key = await newClinicKey();
    const raw = await exportKey(key);
    // Another tab may have made one meanwhile: keep whichever was stored first.
    const again = await db.settings.get(KEY_SETTING);
    if (typeof again?.value === "string") return importKey(again.value);
    await db.settings.put({ key: KEY_SETTING, value: raw });
    return importKey(raw);
  })();
  keyPromise.catch(() => (keyPromise = null));
  return keyPromise;
}

/** Forget the cached key (after "Reset all data" clears the settings table). */
export function forgetClinicKey(): void {
  keyPromise = null;
}

/** The FHIR bundle for one session, from the tablet's own tables. */
async function sessionFhir(sessionId: string, pack: Pack) {
  const session = await db.sessions.get(sessionId);
  if (!session) return null;
  const [patient, abilities, acoustics, consents, guardian] = await Promise.all([
    db.patients.get(session.patientId),
    db.abilities.where("sessionId").equals(sessionId).toArray(),
    db.acoustics.where("sessionId").equals(sessionId).toArray(),
    consentEntries(session.patientId),
    db.guardians.where("patientId").equals(session.patientId).first(),
  ]);
  if (!patient) return null;
  return {
    session,
    fhir: buildFhirBundle({
      patient,
      stateName: pack.name.en,
      session,
      abilities,
      acoustic: acoustics.find((a) => a.source !== "album") ?? null,
      consent: consents.at(-1) ?? null,
      guardianName: guardian?.name,
      clinicName: pack.demo.clinic.name,
      disclaimer: pack.strings["c.disclaimer"].en,
      generatedAt: timeKey(demoNow()),
    }),
  };
}

/**
 * At the end of a session: one encrypted bundle on the tablet, only if the latest consent entry allows sharing.
 * Returns the bundle, or null when sharing is off (nothing is created).
 */
export async function createSessionBundle(sessionId: string, pack: Pack): Promise<BundleRow | null> {
  const session = await db.sessions.get(sessionId);
  if (!session) return null;
  const consent = (await consentEntries(session.patientId)).at(-1);
  if (!shareAllowed(consent)) return null;
  const made = await sessionFhir(sessionId, pack);
  if (!made) return null;
  const bundle = await makeBundle({
    key: await clinicKey(),
    fhir: made.fhir,
    patientId: session.patientId,
    sessionId,
    clinicId: pack.demo.clinic.id,
    createdAt: timeKey(demoNow()),
  });
  await db.bundles.put(bundle);
  return bundle;
}

/** The seeded Phase A bundles get real encrypted payloads too (called after seeding). */
export async function sealSeededBundles(pack: Pack): Promise<void> {
  const key = await clinicKey();
  for (const b of await db.bundles.filter((x) => !x.payloadCipher).toArray()) {
    const made = await sessionFhir(b.sessionId, pack);
    if (!made) continue;
    const sealed = await makeBundle({ key, fhir: made.fhir, patientId: b.patientId, sessionId: b.sessionId, clinicId: pack.demo.clinic.id, createdAt: b.createdAt, id: b.id });
    await db.bundles.update(b.id, { payloadCipher: sealed.payloadCipher, iv: sealed.iv, sha256: sealed.sha256, sizeBytes: sealed.sizeBytes });
  }
}

/** Moves every bundle at one holder to the next, one at a time (onStep lets the screen animate each card). */
async function move(from: Holder, to: Holder, onEach?: (b: BundleRow) => Promise<void>): Promise<BundleRow[]> {
  const list = (await db.bundles.where("holder").equals(from).toArray()).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  for (const b of list) {
    if (to === "clinic") await receiveAtClinic(b);
    await db.bundles.update(b.id, { holder: to, hops: [...b.hops, { holder: to, at: timeKey(demoNow()) }] });
    await onEach?.(b);
  }
  return list;
}

/** "Collect": the ASHA's phone takes the tablet's bundles and brings back receipts for ones delivered earlier. */
export async function collectBundles(onEach?: (b: BundleRow) => Promise<void>): Promise<BundleRow[]> {
  const delivered = await db.bundles.where("holder").equals("clinic").filter((b) => !b.receiptAt).toArray();
  for (const b of delivered) await db.bundles.update(b.id, { receiptAt: timeKey(demoNow()) });
  return move("tablet", "asha", onEach);
}

/** "Deliver": the phone hands its bundles to the health centre, which decrypts and merges each one. */
export async function deliverBundles(onEach?: (b: BundleRow) => Promise<void>): Promise<BundleRow[]> {
  return move("asha", "clinic", onEach);
}

/** The health centre opens a bundle (seal, decryption, envelope match) and shows the session in the clinic view. */
async function receiveAtClinic(b: Pick<BundleRow, "payloadCipher" | "iv" | "sha256" | "sessionId">): Promise<void> {
  const fhir = await openBundle(await clinicKey(), b);
  // The session's numbers are already in this device's tables (one device plays every role in the demo);
  // the merge marks them as received, so the clinic view shows them from now on.
  await db.sessions.update(b.sessionId, { atClinic: true });
  return void fhir;
}

/**
 * "Load a bundle file": the health centre receives a .bundle.json file. Checks the seal and decrypts before
 * anything is stored; a changed file throws a BundleError with a plain message and changes nothing.
 */
export async function importBundleFile(text: string): Promise<BundleRow> {
  const b = parseBundleFile(text);
  await receiveAtClinic(b);
  const at = timeKey(demoNow());
  const stored: BundleRow = { ...b, holder: "clinic", hops: [...(b.hops ?? []), { holder: "clinic", at }] };
  await db.bundles.put(stored);
  return stored;
}
