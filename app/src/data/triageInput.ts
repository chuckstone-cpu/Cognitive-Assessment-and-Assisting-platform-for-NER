// Builds the triage engine's input from database rows (task B4). Pure: used by the seed and at runtime.
import { triage, type Finding, type TriageInput } from "@/engine/triage";
import type { AbilityRow, AcousticRow, AlertRow, PatientRow, SessionRow } from "./types";

export function triageInputFor(
  patient: Pick<PatientRow, "id" | "schooling">,
  rows: { sessions: SessionRow[]; abilities: AbilityRow[]; acoustics: AcousticRow[] },
  today: string,
): TriageInput {
  const mine = <T extends { patientId: string }>(xs: T[]) => xs.filter((x) => x.patientId === patient.id);
  const bySession = new Map<string, { date: string; sum: number; n: number }>();
  for (const a of mine(rows.abilities)) {
    const s = bySession.get(a.sessionId) ?? { date: a.date, sum: 0, n: 0 };
    s.sum += a.theta;
    s.n += 1;
    bySession.set(a.sessionId, s);
  }
  const sessions = mine(rows.sessions);
  return {
    today,
    schooling: patient.schooling,
    thetas: [...bySession.values()].map((s) => ({ date: s.date, theta: s.sum / s.n })),
    // Only the animal-names game is a comparable voice task (album talk is left out).
    voice: mine(rows.acoustics).filter((a) => a.source !== "album").map((a) => ({ date: a.date, jitterPct: a.jitterPct, shimmerPct: a.shimmerPct })),
    checks: sessions.filter((s) => s.kind === "check" && s.complete && s.total !== null).map((s) => ({ date: s.date, total: s.total! })),
    sessionDates: sessions.map((s) => s.date),
  };
}

export function alertFromFinding(patientId: string, f: Finding): AlertRow {
  return {
    id: `alert-${patientId}-${f.rule}`,
    patientId,
    rule: f.rule,
    audience: [...f.audience],
    ashaColour: f.ashaColour,
    urgent: f.urgent,
    raisedAt: `${f.raisedOn}T10:00:00`,
    status: "open",
    detail: f.detail,
  };
}

/** The alerts the four rules raise for one patient today. */
export function computeAlerts(patient: Pick<PatientRow, "id" | "schooling">, rows: Parameters<typeof triageInputFor>[1], today: string): AlertRow[] {
  return triage(triageInputFor(patient, rows, today)).map((f) => alertFromFinding(patient.id, f));
}
