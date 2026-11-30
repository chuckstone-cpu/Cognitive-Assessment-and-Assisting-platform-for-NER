import { usePack } from "@/pack";
import { useDemoStore } from "./clock";
import { db } from "./db";
import { useLive } from "./store";
import type { GuardianRow, PatientRow } from "./types";

/**
 * The patient the patient area is showing (chosen on the demo console), with their guardian.
 * patient is undefined while loading and null when the database has no such patient (for example after a reset).
 */
export function useCurrentPatient(): { patientId: string; patient: PatientRow | null | undefined; guardian: GuardianRow | null | undefined } {
  const pack = usePack();
  const chosen = useDemoStore((s) => s.currentPatientId);
  const patientId = chosen ?? pack.demo.defaultPatientId;
  const patient = useLive(async () => (await db.patients.get(patientId)) ?? null, [patientId]);
  const guardian = useLive(async () => (await db.guardians.where("patientId").equals(patientId).first()) ?? null, [patientId]);
  return { patientId, patient, guardian };
}
