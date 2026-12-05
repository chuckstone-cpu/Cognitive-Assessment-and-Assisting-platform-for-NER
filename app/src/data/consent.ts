import { db } from "./db";
import { useLive } from "./store";
import { demoNow, timeKey } from "./clock";
import { ledgerOrder, sealEntry, verifyLedger, type LedgerCheck } from "@/sync/ledger";
import type { ConsentRow, ConsentScopes, GuardianRow, PatientRow, PatientSettings } from "./types";

// Consent (01_BUILD_SPEC sections 7.6, 7.10, 10.3). Every entry is sealed onto a SHA-256 hash chain (task C1):
// hash = SHA-256(prevHash + canonical JSON of the rest of the entry).

export const DEFAULT_SCOPES: ConsentScopes = { games: true, voice: true, camera: true, share: true, research: false };

export async function consentEntries(patientId: string): Promise<ConsentRow[]> {
  return (await db.consents.where("patientId").equals(patientId).toArray()).sort(ledgerOrder);
}

/**
 * Seals a new entry onto the end of the patient's chain and stores it. Not inside another transaction: the
 * SHA-256 is an async browser call, and an IndexedDB transaction closes while it waits.
 */
async function appendConsent(entry: Omit<ConsentRow, "prevHash" | "hash">): Promise<void> {
  const last = (await consentEntries(entry.patientId)).at(-1);
  await db.consents.add(await sealEntry({ ...entry, prevHash: null, hash: null }, last));
}

/** "Verify ledger": recomputes every hash in order and reports the first broken row, if any. */
export async function verifyConsentLedger(patientId: string): Promise<LedgerCheck> {
  return verifyLedger(await consentEntries(patientId));
}

/** The latest ledger entry and the whole ledger for a patient, live. */
export function useConsent(patientId: string) {
  const entries = useLive(() => consentEntries(patientId), [patientId]);
  const latest = entries?.at(-1) ?? null;
  return { entries, latest, active: !!latest && latest.action !== "withdraw" };
}

let counter = 0;
const newId = (patientId: string) => `consent-${patientId}-${Date.now()}-${counter++}`;

/**
 * Step 5 of onboarding: the only moment anything from the wizard is written (task A13).
 * Saves the guardian and the guardian's details about the patient in one transaction, then seals the first consent entry.
 */
export async function grantConsent(input: {
  guardian: GuardianRow;
  patientId: string;
  patientUpdates: Partial<PatientRow>;
  scopes: ConsentScopes;
  signature: "drawn" | "typed";
  signedName: string;
}): Promise<void> {
  await db.transaction("rw", db.guardians, db.patients, async () => {
    await db.guardians.put(input.guardian);
    await db.patients.update(input.patientId, input.patientUpdates);
  });
  {
    await appendConsent({
      id: newId(input.patientId),
      patientId: input.patientId,
      guardianId: input.guardian.id,
      at: timeKey(demoNow()),
      action: "grant",
      scopes: { ...input.scopes, games: true },
      signature: input.signature,
      signedName: input.signedName,
    });
  }
}

/** A toggle changed on the consent page: one new ledger entry with the full new set of choices. */
export async function changeConsent(patientId: string, guardianId: string, scopes: ConsentScopes): Promise<void> {
  await appendConsent({ id: newId(patientId), patientId, guardianId, at: timeKey(demoNow()), action: "change", scopes: { ...scopes, games: true } });
}

/**
 * Withdraw all consent and delete this patient's data on the tablet (section 7.10). The patient's name stays
 * (so the tablet still knows who it belongs to); everything recorded about them is deleted, and the ledger keeps
 * a single "withdraw" entry as the trace that consent ended.
 */
export async function withdrawAndDelete(patientId: string, guardianId: string): Promise<void> {
  const tables = [db.sessions, db.abilities, db.acoustics, db.alerts, db.bundles, db.familyPhotos, db.lessonsRead, db.consents, db.guardians];
  await db.transaction("rw", [...tables, db.patients], async () => {
    for (const t of tables) await t.where("patientId").equals(patientId).delete();
    await db.patients.update(patientId, { settings: undefined, abha: "", taught: false });
  });
  // The old entries were deleted above, so the withdraw entry starts a new chain of one.
  {
    await appendConsent({
      id: newId(patientId),
      patientId,
      guardianId,
      at: timeKey(demoNow()),
      action: "withdraw",
      scopes: { games: false, voice: false, camera: false, share: false, research: false },
    });
  }
}

/** Counts of everything stored for one patient (for the withdraw check). */
export async function patientDataCounts(patientId: string): Promise<Record<string, number>> {
  const names = ["sessions", "abilities", "acoustics", "alerts", "bundles", "familyPhotos", "lessonsRead", "consents", "guardians"] as const;
  const counts = await Promise.all(names.map((n) => db.table(n).where("patientId").equals(patientId).count()));
  return Object.fromEntries(names.map((n, i) => [n, counts[i]]));
}

export async function savePatientSettings(patientId: string, settings: PatientSettings): Promise<void> {
  await db.patients.update(patientId, { settings });
}

/** A correctly formatted mock ABHA number (NN-NNNN-NNNN-NNNN). Made locally; no call to the NHA. */
export function mockAbhaNumber(): string {
  const d = Array.from({ length: 14 }, (_, i) => (i === 0 ? 1 + Math.floor(Math.random() * 9) : Math.floor(Math.random() * 10))).join("");
  return `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6, 10)}-${d.slice(10, 14)}`;
}

/** True when the latest consent entry is active and allows sharing: a sync bundle may be created (section 10.5). */
export function shareAllowed(latest: ConsentRow | null | undefined): boolean {
  return !!latest && latest.action !== "withdraw" && latest.scopes.share === true;
}

/** True when the latest consent entry is active and allows voice measurements (01_BUILD_SPEC section 10.3). */
export function voiceAllowed(latest: ConsentRow | null | undefined): boolean {
  return !!latest && latest.action !== "withdraw" && latest.scopes.voice === true;
}

/** True when the latest consent entry is active and allows the camera (01_BUILD_SPEC section 10.3). */
export function cameraAllowed(latest: ConsentRow | null | undefined): boolean {
  return !!latest && latest.action !== "withdraw" && latest.scopes.camera === true;
}
