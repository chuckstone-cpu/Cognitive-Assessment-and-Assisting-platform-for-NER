import type { SchoolingBand } from "@/pack/types";

// RUDAS-style screening cut-offs (01_BUILD_SPEC section 9.2). The one place they are set.
// A score at or below the cut-off for the person's schooling band is flagged.
//
//   0 to 6 years of schooling: 24 (the submitted plan uses 25/30 as the threshold for this band)
//   7 years or more:           22 (the original validation used 23 as the cut point)
//
// CLINICIAN SIGN-OFF NEEDED: these thresholds must be approved by a clinician before any real use.
export const CUTOFFS: Record<SchoolingBand, number> = { "0-6": 24, "7+": 22 };

export const MAX_TOTAL = 30;

export function cutoffFor(band: SchoolingBand): number {
  return CUTOFFS[band];
}

/** True when the score is at or below the cut-off: a screening flag, never a diagnosis. */
export function isBelowCutoff(score: number, band: SchoolingBand): boolean {
  return score <= CUTOFFS[band];
}
