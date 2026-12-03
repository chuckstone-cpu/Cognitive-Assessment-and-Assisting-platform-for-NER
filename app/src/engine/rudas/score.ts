// RUDAS-style screening score (01_BUILD_SPEC section 9.2). Pure functions: no UI, no storage.
import { MAX_TOTAL, cutoffFor } from "./cutoffs";

export type RudasDomain = "memory" | "body" | "praxis" | "drawing" | "judgment" | "language";
export type SchoolingBand = "0-6" | "7+";
export const RUDAS_DOMAINS: RudasDomain[] = ["memory", "body", "praxis", "drawing", "judgment", "language"];

/** Maximum points per domain. They sum to 30. */
export const DOMAIN_MAX: Record<RudasDomain, number> = { memory: 8, body: 5, praxis: 2, drawing: 3, judgment: 4, language: 8 };

/**
 * Total out of 30: the sum of the six domain scores, each a whole number within 0 and its maximum.
 * Null unless all six domains have a score.
 */
export function rudasTotal(scores: Partial<Record<RudasDomain, number | null | undefined>>): number | null {
  let total = 0;
  for (const d of RUDAS_DOMAINS) {
    const s = scores[d];
    if (typeof s !== "number" || !Number.isFinite(s)) return null;
    total += Math.min(DOMAIN_MAX[d], Math.max(0, Math.round(s)));
  }
  return total;
}

/**
 * Only the weekly check counts towards the score: it gives the fixed scored item in every domain. Daily
 * practice is adaptive (different items each day), so its points are not comparable and it has no total.
 */
export function sessionTotal(kind: "check" | "practice", scores: Partial<Record<RudasDomain, number | null | undefined>>): number | null {
  return kind === "check" ? rudasTotal(scores) : null;
}

export interface Screening {
  total: number;
  max: number;
  cutoff: number;
  /** At or below the cut-off for the schooling band: a screening flag, never a diagnosis. */
  flagged: boolean;
}

/** The flag for a weekly-check total and the person's schooling band. */
export function screen(total: number, band: SchoolingBand): Screening {
  const cutoff = cutoffFor(band);
  return { total, max: MAX_TOTAL, cutoff, flagged: total <= cutoff };
}
