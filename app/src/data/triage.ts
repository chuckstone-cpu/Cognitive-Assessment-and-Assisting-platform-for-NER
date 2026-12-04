// Runs triage over the local database (task B4): after each session, and when the demo date changes.
import { db } from "./db";
import { computeAlerts } from "./triageInput";
import type { AlertRow } from "./types";

/**
 * Recomputes the alerts for the given patients (all when omitted) and brings the alerts table in line:
 * a new finding is added; an open alert keeps the day it was first raised; an alert the ASHA has already
 * visited is left as it is; an open alert whose rule no longer holds (say, the person played again) is removed.
 * Returns the open alerts after the run.
 */
export async function runTriage(today: string, patientIds?: string[]): Promise<AlertRow[]> {
  return db.transaction("rw", [db.patients, db.sessions, db.abilities, db.acoustics, db.alerts], async () => {
    const patients = (await db.patients.toArray()).filter((p) => !patientIds || patientIds.includes(p.id));
    const ids = patients.map((p) => p.id);
    const [sessions, abilities, acoustics, existing] = await Promise.all([
      db.sessions.where("patientId").anyOf(ids).toArray(),
      db.abilities.where("patientId").anyOf(ids).toArray(),
      db.acoustics.where("patientId").anyOf(ids).toArray(),
      db.alerts.where("patientId").anyOf(ids).toArray(),
    ]);
    const computed = patients.flatMap((p) => computeAlerts(p, { sessions, abilities, acoustics }, today));
    const computedIds = new Set(computed.map((a) => a.id));
    const old = new Map(existing.map((a) => [a.id, a]));
    const puts = computed.flatMap((a) => {
      const prev = old.get(a.id);
      if (prev?.status === "visited") return [];
      return [prev ? { ...a, raisedAt: prev.raisedAt } : a];
    });
    const stale = existing.filter((a) => a.status === "open" && !computedIds.has(a.id)).map((a) => a.id);
    await db.alerts.bulkPut(puts);
    await db.alerts.bulkDelete(stale);
    return (await db.alerts.where("patientId").anyOf(ids).toArray()).filter((a) => a.status === "open");
  });
}
