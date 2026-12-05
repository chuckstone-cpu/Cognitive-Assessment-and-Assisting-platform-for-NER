import {
  addDays,
  db,
  DOMAINS,
  useLive,
  type AcousticRow,
  type AlertRow,
  type ConsentRow,
  type Domain,
  type GuardianRow,
  type PatientRow,
  type SessionRow,
} from "@/data";
import { screen } from "@/engine/rudas";

// Data for the clinic screens (01_BUILD_SPEC sections 7.13 and 7.14), read from the local database.

export interface ThetaPoint {
  date: string;
  sessionId: string;
  theta: number;
  /** Standard error of the mean of the six domain estimates (independent dimensions). */
  se: number;
  band: [number, number];
}

export interface DomainPoint {
  date: string;
  theta: number;
  /** Median response time in seconds. */
  rtS: number | null;
  items: number;
  correct: number;
}

const round = (n: number, p = 2) => Math.round(n * 10 ** p) / 10 ** p;

/**
 * Sessions played on the tablet whose bundle has not reached the health centre yet (task C3). The clinic view
 * leaves them, and their ability and voice rows, out until "deliver" (or a bundle file) brings them in.
 */
async function notYetAtClinic(patientId?: string): Promise<Set<string>> {
  const sessions = patientId ? await db.sessions.where("patientId").equals(patientId).toArray() : await db.sessions.toArray();
  return new Set(sessions.filter((s) => s.atClinic === false).map((s) => s.id));
}

/** Overall ability per session: the mean of the six domain thetas, with SE = sqrt(sum se^2) / 6. */
export async function thetaSeries(patientId: string): Promise<ThetaPoint[]> {
  const hidden = await notYetAtClinic(patientId);
  const rows = (await db.abilities.where("patientId").equals(patientId).toArray()).filter((r) => !hidden.has(r.sessionId));
  const bySession = new Map<string, { date: string; thetas: number[]; ses: number[] }>();
  for (const r of rows) {
    const s = bySession.get(r.sessionId) ?? { date: r.date, thetas: [], ses: [] };
    s.thetas.push(r.theta);
    s.ses.push(r.se);
    bySession.set(r.sessionId, s);
  }
  return [...bySession.entries()]
    .map(([sessionId, s]) => {
      const theta = s.thetas.reduce((a, b) => a + b, 0) / s.thetas.length;
      const se = Math.sqrt(s.ses.reduce((a, b) => a + b * b, 0)) / s.ses.length;
      return { date: s.date, sessionId, theta: round(theta), se: round(se, 3), band: [round(theta - se), round(theta + se)] as [number, number] };
    })
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function baselineOf(series: { date: string; theta: number }[]): number | null {
  if (!series.length) return null;
  const end = addDays(series[0].date, 14);
  const first = series.filter((p) => p.date < end);
  return round(first.reduce((a, b) => a + b.theta, 0) / first.length);
}

/** Mean theta of the last 30 days against the 30 days before: up, down or flat (more than 0.15 counts). */
export function trendOf(series: ThetaPoint[], today: string): "up" | "down" | "flat" {
  const mean = (xs: ThetaPoint[]) => (xs.length ? xs.reduce((a, b) => a + b.theta, 0) / xs.length : NaN);
  const recent = series.filter((p) => p.date >= addDays(today, -30));
  const before = series.filter((p) => p.date < addDays(today, -30) && p.date >= addDays(today, -60));
  const d = mean(recent) - mean(before);
  if (!Number.isFinite(d)) return "flat";
  return d > 0.15 ? "up" : d < -0.15 ? "down" : "flat";
}

export function latestCheck(sessions: SessionRow[]): SessionRow | null {
  return sessions.filter((s) => s.kind === "check" && s.complete && s.total !== null).sort((a, b) => a.date.localeCompare(b.date)).at(-1) ?? null;
}

export function maskAbha(abha: string): string {
  return abha ? `XX-XXXX-XXXX-${abha.slice(-4)}` : "-";
}

export interface ClinicRow {
  patient: PatientRow;
  lastSession: string | null;
  check: SessionRow | null;
  flagged: boolean;
  trend: "up" | "down" | "flat";
  alerts: AlertRow[];
}

/** The clinic list, alerts first (section 7.13). */
export function useClinicList(today: string) {
  return useLive(async () => {
    const [patients, sessions, alerts] = await Promise.all([db.patients.toArray(), db.sessions.toArray(), db.alerts.toArray()]);
    const rows: ClinicRow[] = [];
    for (const p of patients) {
      const own = sessions.filter((s) => s.patientId === p.id && s.complete && s.atClinic !== false);
      const check = latestCheck(own);
      const open = alerts.filter((a) => a.patientId === p.id && a.status === "open" && a.audience.includes("clinic"));
      rows.push({
        patient: p,
        lastSession: own.map((s) => s.date).sort().at(-1) ?? null,
        check,
        flagged: !!check && screen(check.total!, p.schooling).flagged,
        trend: trendOf(await thetaSeries(p.id), today),
        alerts: open,
      });
    }
    return rows.sort((a, b) => b.alerts.length - a.alerts.length || Number(b.flagged) - Number(a.flagged) || a.patient.name.en.localeCompare(b.patient.name.en));
  }, [today]);
}

export interface PatientRecord {
  patient: PatientRow;
  guardian: GuardianRow | null;
  consent: ConsentRow | null;
  sessions: SessionRow[];
  check: SessionRow | null;
  theta: ThetaPoint[];
  baseline: number | null;
  domains: Record<Domain, DomainPoint[]>;
  acoustics: AcousticRow[];
  alerts: AlertRow[];
}

export function usePatientRecord(id: string | undefined) {
  return useLive(async (): Promise<PatientRecord | null> => {
    if (!id) return null;
    const patient = await db.patients.get(id);
    if (!patient) return null;
    const [guardian, consents, sessions, abilities, acoustics, alerts] = await Promise.all([
      db.guardians.where("patientId").equals(id).first(),
      db.consents.where("patientId").equals(id).toArray(),
      db.sessions.where("patientId").equals(id).toArray(),
      db.abilities.where("patientId").equals(id).toArray(),
      db.acoustics.where("patientId").equals(id).toArray(),
      db.alerts.where("patientId").equals(id).toArray(),
    ]);
    const hidden = new Set(sessions.filter((s) => s.atClinic === false).map((s) => s.id));
    const done = sessions.filter((s) => s.complete && !hidden.has(s.id)).sort((a, b) => a.date.localeCompare(b.date));
    const bySession = new Map(done.map((s) => [s.id, s]));
    const domains = Object.fromEntries(
      DOMAINS.map((d) => [
        d,
        abilities
          .filter((a) => a.domain === d && !hidden.has(a.sessionId))
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((a): DomainPoint => {
            const r = bySession.get(a.sessionId)?.domains[d];
            return { date: a.date, theta: a.theta, rtS: r ? round(r.medianRtMs / 1000, 1) : null, items: r?.items ?? 0, correct: r?.correct ?? 0 };
          }),
      ]),
    ) as Record<Domain, DomainPoint[]>;
    const theta = await thetaSeries(id);
    return {
      patient,
      guardian: guardian ?? null,
      consent: consents.sort((a, b) => a.at.localeCompare(b.at)).at(-1) ?? null,
      sessions: done,
      check: latestCheck(done),
      theta,
      baseline: baselineOf(theta),
      domains,
      // Only the animal-names game is a comparable task; album talk is stored but kept out of the trend.
      acoustics: acoustics.filter((a) => a.source !== "album" && !hidden.has(a.sessionId)).sort((a, b) => a.date.localeCompare(b.date)),
      alerts: alerts.sort((a, b) => a.raisedAt.localeCompare(b.raisedAt)),
    };
  }, [id]);
}

/** Baseline band (mean plus or minus one SD of the first 14 days) for a voice measure. */
export function voiceBaseline(rows: AcousticRow[], key: keyof AcousticRow): { lo: number; hi: number; mean: number } | null {
  if (!rows.length) return null;
  const end = addDays(rows[0].date, 14);
  const xs = rows.filter((r) => r.date < end).map((r) => Number(r[key]));
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const sd = Math.sqrt(xs.reduce((a, b) => a + (b - mean) ** 2, 0) / xs.length);
  return { mean: round(mean), lo: round(mean - sd), hi: round(mean + sd) };
}
