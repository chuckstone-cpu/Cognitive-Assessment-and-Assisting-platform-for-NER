// Time-weighted credit (01_BUILD_SPEC section 9.1): slowing down lowers ability even when answers stay right.

/** How many of a person's first sessions make their response-time baseline. */
export const BASELINE_SESSIONS = 10;
/** Fewer sessions than this and there is no baseline yet: credit is not time-weighted. */
export const MIN_BASELINE_SESSIONS = 3;

/** Median of the response times from the first sessions, or null when there are too few. */
export function rtBaseline(firstSessionRtsMs: number[]): number | null {
  const rts = firstSessionRtsMs.slice(0, BASELINE_SESSIONS).filter((x) => Number.isFinite(x) && x > 0);
  if (rts.length < MIN_BASELINE_SESSIONS) return null;
  const sorted = [...rts].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Credit for a response. A right answer at or under 1.5 x baseline keeps full credit; at or over 3 x baseline
 * it keeps half; linear in between. Wrong stays 0. Partial credit (0 to 1) is scaled the same way.
 */
export function timeWeightedCredit(correct: number, rtMs: number, baselineMs: number | null): number {
  const u = Math.min(1, Math.max(0, correct));
  if (!baselineMs || baselineMs <= 0 || !(rtMs > 0)) return u;
  const lo = 1.5 * baselineMs;
  const hi = 3 * baselineMs;
  const factor = rtMs <= lo ? 1 : rtMs >= hi ? 0.5 : 1 - (0.5 * (rtMs - lo)) / (hi - lo);
  return u * factor;
}
