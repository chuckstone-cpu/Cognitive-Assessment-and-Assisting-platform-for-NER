import { liveQuery } from "dexie";
import { useEffect, useState } from "react";
import type { Pack } from "@/pack/types";
import { addDays, daysBetween, demoToday, timeKey, demoNow } from "./clock";
import { clearAll, db, TABLE_NAMES } from "./db";
import { sessionTotal } from "@/engine/rudas";
import { generateSeed, SEED_VERSION } from "./seed";
import { runTriage } from "./triage";
import { forgetClinicKey, sealSeededBundles } from "./bundles";
import { DOMAINS, type Domain, type DomainResult, type SessionRow, type StepRecord } from "./types";

/** Re-runs a database query whenever the tables it reads change. Undefined until the first answer. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[]): T | undefined {
  const [value, setValue] = useState<T | undefined>(undefined);
  useEffect(() => {
    const sub = liveQuery(query).subscribe({ next: setValue, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}

/** Replaces everything in the database with the demo seed for the demo clock's today. */
export async function seedDatabase(pack: Pack): Promise<void> {
  const data = generateSeed(pack, demoToday());
  await clearAll();
  forgetClinicKey();
  await db.transaction("rw", TABLE_NAMES.map((n) => db.table(n)), async () => {
    await db.patients.bulkAdd(data.patients);
    await db.guardians.bulkAdd(data.guardians);
    await db.sessions.bulkAdd(data.sessions);
    await db.abilities.bulkAdd(data.abilities);
    await db.acoustics.bulkAdd(data.acoustics);
    await db.alerts.bulkAdd(data.alerts);
    await db.bundles.bulkAdd(data.bundles);
    await db.settings.put({ key: "seed", value: { version: SEED_VERSION, seededFor: demoToday() } });
  });
  // The seeded bundles get real encrypted payloads, under a new clinic key (task C3).
  await sealSeededBundles(pack);
}

const FIRST_RUN_KEY = "xoworoni.seededOnce";

let firstRun: Promise<void> | null = null;

/**
 * Seeds the database the first time the app runs in this browser (task A4). Reset does not trigger it again.
 * Runs at most once per page load, even if called twice (React runs effects twice in development).
 */
export function ensureSeeded(pack: Pack): Promise<void> {
  firstRun ??= seedOnFirstRun(pack);
  return firstRun;
}

async function seedOnFirstRun(pack: Pack): Promise<void> {
  let seededBefore = false;
  try {
    seededBefore = localStorage.getItem(FIRST_RUN_KEY) === "yes";
  } catch {
    // Storage blocked: fall back to checking the database.
  }
  if (seededBefore) return;
  if ((await db.patients.count()) === 0) await seedDatabase(pack);
  try {
    localStorage.setItem(FIRST_RUN_KEY, "yes");
  } catch {
    // Nothing to remember it in; the patient count check above keeps this safe.
  }
}

/** SHA-256 of every table's rows (bundle payloads aside), so two seeds can be compared at a glance. */
export async function dataFingerprint(): Promise<string> {
  const dump: Record<string, unknown[]> = {};
  for (const name of TABLE_NAMES) {
    if (name === "settings" || name === "familyPhotos") continue;
    // Encrypted payloads differ on every seed by design (new key, random IV): leave them out of the comparison.
    const rows = (await db.table(name).toArray()).map((r) => (name === "bundles" ? { ...r, payloadCipher: null, iv: null, sha256: null, sizeBytes: null } : r));
    dump[name] = rows.sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
  }
  const bytes = new TextEncoder().encode(JSON.stringify(dump));
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// ---- Live sessions (the patient area) ----

/** A weekly check is due when there has been no check session in the last seven days. */
export async function nextSessionKind(patientId: string, today: string): Promise<SessionRow["kind"]> {
  const sessions = await db.sessions.where("patientId").equals(patientId).toArray();
  const lastCheck = sessions
    .filter((s) => s.kind === "check" && s.date < today)
    .map((s) => s.date)
    .sort()
    .at(-1);
  return !lastCheck || daysBetween(lastCheck, today) >= 7 ? "check" : "practice";
}

export async function startLiveSession(patientId: string): Promise<SessionRow> {
  const today = demoToday();
  const now = timeKey(demoNow());
  const row: SessionRow = {
    id: `${patientId}-${today}-${crypto.randomUUID().slice(0, 8)}`,
    patientId,
    date: today,
    startedAt: now,
    endedAt: null,
    kind: await nextSessionKind(patientId, today),
    complete: false,
    source: "live",
    atClinic: false,
    domains: {},
    total: null,
    steps: [],
    flowers: 0,
    helperAssisted: false,
  };
  await db.sessions.add(row);
  return row;
}

/** Saves one finished step right away, so a session left half way is still on record (rule F5). */
export async function saveStep(
  sessionId: string,
  step: StepRecord,
  update: { domain?: Domain; domainResult?: DomainResult; flower?: boolean },
): Promise<void> {
  await db.sessions
    .where("id")
    .equals(sessionId)
    .modify((s) => {
      s.steps.push(step);
      if (update.domain && update.domainResult) s.domains[update.domain] = update.domainResult;
      if (update.flower) s.flowers += 1;
      s.helperAssisted ||= step.helperAssisted;
      s.endedAt = step.endedAt;
    });
}

/** Marks the session complete. A weekly check with all six domain scores records its total out of 30. */
export async function finishSession(sessionId: string): Promise<void> {
  const row = await db.sessions.get(sessionId);
  const total = row ? sessionTotal(row.kind, Object.fromEntries(DOMAINS.map((d) => [d, row.domains[d]?.score]))) : null;
  await db.sessions.update(sessionId, { complete: true, endedAt: timeKey(demoNow()), total });
  // Triage runs after each session (section 9.5).
  if (row) await runTriage(demoToday(), [row.patientId]);
}

export async function markTaught(patientId: string, taught = true): Promise<void> {
  await db.patients.update(patientId, { taught });
}

export { addDays };
