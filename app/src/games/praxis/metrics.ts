export type Pad = "left" | "right";

export interface DrumTap {
  pad: Pad;
  /** Milliseconds since the play phase began. */
  t: number;
}

export interface DrumMetrics {
  taps: number;
  /** Share of consecutive tap pairs that are on different pads. */
  alternation: number;
  /** Standard deviation / mean of the intervals between taps. 1 when there are too few taps to tell. */
  cv: number;
  meanIntervalMs: number | null;
}

export function drumMetrics(taps: DrumTap[]): DrumMetrics {
  const sorted = [...taps].sort((a, b) => a.t - b.t);
  const pairs = sorted.length - 1;
  let switches = 0;
  const intervals: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].pad !== sorted[i - 1].pad) switches++;
    intervals.push(sorted[i].t - sorted[i - 1].t);
  }
  const mean = intervals.length ? intervals.reduce((a, b) => a + b, 0) / intervals.length : null;
  let cv = 1;
  if (intervals.length >= 2 && mean && mean > 0) {
    const variance = intervals.reduce((a, b) => a + (b - mean) ** 2, 0) / intervals.length;
    cv = Math.sqrt(variance) / mean;
  }
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return {
    taps: sorted.length,
    alternation: pairs > 0 ? round(switches / pairs) : 0,
    cv: round(cv),
    meanIntervalMs: mean === null ? null : Math.round(mean),
  };
}

/**
 * Game 3 scoring (01_BUILD_SPEC section 8, game 3): 2 if alternation >= 0.9, cv <= 0.25 and at least 10 taps;
 * 1 if alternation >= 0.6 and at least 6 taps; else 0.
 */
export function scoreDrum(m: DrumMetrics): 0 | 1 | 2 {
  if (m.alternation >= 0.9 && m.cv <= 0.25 && m.taps >= 10) return 2;
  if (m.alternation >= 0.6 && m.taps >= 6) return 1;
  return 0;
}
