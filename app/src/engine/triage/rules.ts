// Exception-based triage (01_BUILD_SPEC section 9.5). Pure functions over a person's own numbers.
// The ASHA never receives "not playing": that rule goes to the family only.
import { screen, type SchoolingBand } from "../rudas/score";
import { TRIAGE } from "./config";

export type TriageRule = "decline" | "voice" | "belowCutoff" | "notPlaying";
export type Audience = "asha" | "clinic" | "family";

export interface TriageInput {
  /** Demo today, "YYYY-MM-DD". */
  today: string;
  schooling: SchoolingBand;
  /** Overall ability per session (mean of the six domain thetas), any order. */
  thetas: { date: string; theta: number }[];
  /** Voice numbers per session from the animal-names game, any order. */
  voice: { date: string; jitterPct: number; shimmerPct: number }[];
  /** Weekly checks with a total out of 30, any order. */
  checks: { date: string; total: number }[];
  /** Dates of every session played, any order. */
  sessionDates: string[];
}

export interface Finding {
  rule: TriageRule;
  audience: Audience[];
  /** Bar colour on the ASHA card; null when the alert is not for the ASHA. */
  ashaColour: "amber" | "blue" | null;
  urgent: boolean;
  /** The day the evidence is from. */
  raisedOn: string;
  /** The numbers behind the decision, for the clinic and for checking. */
  detail: Record<string, number | string | boolean>;
}

const DAY_MS = 86_400_000;
const dayNumber = (key: string) => Math.floor(Date.parse(`${key}T12:00:00Z`) / DAY_MS);
export const daysBetween = (from: string, to: string) => dayNumber(to) - dayNumber(from);
export const addDays = (key: string, n: number) => new Date((dayNumber(key) + n) * DAY_MS).toISOString().slice(0, 10);

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
/** Sample standard deviation (n - 1); 0 for fewer than two values. */
const sd = (xs: number[]) => {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
};
const byDate = <T extends { date: string }>(xs: T[]) => [...xs].sort((a, b) => a.date.localeCompare(b.date));
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** The first 14 days of a record, counted from its first date. */
function baseline<T extends { date: string }>(sorted: T[]): T[] {
  if (!sorted.length) return [];
  const end = addDays(sorted[0].date, TRIAGE.baselineDays);
  return sorted.filter((x) => x.date < end);
}

/** Sustained decline: last-30-day mean theta at least 1 SD below the baseline mean (SD at least 0.3), 8+ sessions. */
export function checkDecline(input: Pick<TriageInput, "today" | "thetas">): Finding | null {
  const c = TRIAGE.decline;
  const sorted = byDate(input.thetas);
  const base = baseline(sorted);
  const windowStart = addDays(input.today, -c.windowDays);
  const window = sorted.filter((x) => x.date > windowStart && x.date <= input.today && !base.includes(x));
  if (base.length < c.minBaselineSessions || window.length < c.minSessionsInWindow) return null;
  const baseMean = mean(base.map((x) => x.theta));
  const usedSd = Math.max(sd(base.map((x) => x.theta)), c.minSd);
  const windowMean = mean(window.map((x) => x.theta));
  const drop = (baseMean - windowMean) / usedSd;
  if (drop < c.sdsBelow) return null;
  return {
    rule: "decline",
    audience: ["asha", "clinic"],
    ashaColour: "amber",
    urgent: false,
    raisedOn: window.at(-1)!.date,
    detail: { baselineMean: r3(baseMean), windowMean: r3(windowMean), sd: r3(usedSd), sdsBelow: r3(drop), sessionsInWindow: window.length },
  };
}

/** Sudden voice change: jitter or shimmer more than 2.5 baseline SDs above baseline in 2 of the last 3 sessions. */
export function checkVoice(input: Pick<TriageInput, "voice">): Finding | null {
  const c = TRIAGE.voice;
  const sorted = byDate(input.voice);
  const base = baseline(sorted);
  const last = sorted.slice(-c.lastSessions).filter((x) => !base.includes(x));
  if (base.length < c.minBaselineSessions || last.length < c.minHits) return null;
  const limit = (key: "jitterPct" | "shimmerPct") => {
    const values = base.map((x) => x[key]);
    return mean(values) + c.sdsAbove * sd(values);
  };
  const jitterLimit = limit("jitterPct");
  const shimmerLimit = limit("shimmerPct");
  const hits = last.filter((x) => x.jitterPct > jitterLimit || x.shimmerPct > shimmerLimit).length;
  if (hits < c.minHits) return null;
  return {
    rule: "voice",
    audience: ["asha", "clinic"],
    ashaColour: "amber",
    urgent: true,
    raisedOn: last.at(-1)!.date,
    detail: { jitterLimit: r3(jitterLimit), shimmerLimit: r3(shimmerLimit), hits, of: last.length },
  };
}

/** Below cut-off: the latest two weekly checks both at or below the cut-off for the schooling band. */
export function checkBelowCutoff(input: Pick<TriageInput, "checks" | "schooling">): Finding | null {
  const n = TRIAGE.belowCutoff.checksInARow;
  const latest = byDate(input.checks).slice(-n);
  if (latest.length < n || !latest.every((c) => screen(c.total, input.schooling).flagged)) return null;
  return {
    rule: "belowCutoff",
    audience: ["clinic", "asha"],
    ashaColour: "blue",
    urgent: false,
    raisedOn: latest.at(-1)!.date,
    detail: { totals: latest.map((c) => c.total).join(", "), cutoff: screen(0, input.schooling).cutoff },
  };
}

/** Not playing: no session for 5 days. Family only. Quiet for someone who has never played. */
export function checkNotPlaying(input: Pick<TriageInput, "today" | "sessionDates">): Finding | null {
  const last = [...input.sessionDates].sort().at(-1);
  if (!last) return null;
  const days = daysBetween(last, input.today);
  if (days < TRIAGE.notPlaying.days) return null;
  return {
    rule: "notPlaying",
    audience: ["family"],
    ashaColour: null,
    urgent: false,
    raisedOn: addDays(last, TRIAGE.notPlaying.days),
    detail: { lastSession: last, daysSince: days },
  };
}

/** All four rules for one person. */
export function triage(input: TriageInput): Finding[] {
  return [checkDecline(input), checkVoice(input), checkBelowCutoff(input), checkNotPlaying(input)].filter((f): f is Finding => f !== null);
}
