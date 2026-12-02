import { db, useLive, type AlertRow, type PatientRow } from "@/data";

export interface AshaAlert {
  alert: AlertRow;
  patient: PatientRow;
}

const rank = (a: AlertRow) => (a.urgent ? 0 : a.ashaColour === "amber" ? 1 : 2);

/**
 * Exception-based triage (01_BUILD_SPEC section 7.11): only open alerts addressed to the ASHA, most urgent first.
 * Family-only alerts ("not playing") never reach this list. There is no list of healthy patients to browse.
 */
export function useAshaAlerts() {
  return useLive(async () => {
    const [alerts, patients] = await Promise.all([db.alerts.toArray(), db.patients.toArray()]);
    const byId = new Map(patients.map((p) => [p.id, p]));
    const open = alerts
      .filter((a) => a.status === "open" && a.audience.includes("asha") && byId.has(a.patientId))
      .sort((a, b) => rank(a) - rank(b) || b.raisedAt.localeCompare(a.raisedAt))
      .map((alert): AshaAlert => ({ alert, patient: byId.get(alert.patientId)! }));
    const flagged = new Set(open.map((x) => x.patient.id));
    return { open, fine: patients.filter((p) => !flagged.has(p.id)).length };
  }, []);
}

export async function markVisited(alertId: string, outcome: NonNullable<AlertRow["outcome"]>): Promise<void> {
  await db.alerts.update(alertId, { status: "visited", outcome });
}
