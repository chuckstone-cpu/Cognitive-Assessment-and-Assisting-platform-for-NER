import { describe, expect, it } from "vitest";
import { addDays } from "./rules";
import { TRIAGE, checkBelowCutoff, checkDecline, checkNotPlaying, checkVoice, triage } from "./index";

const TODAY = "2026-12-04";
const START = addDays(TODAY, -89);

/** A baseline in the first 14 days, then sessions in the last 30 days with the given thetas. */
function history(baseline: number[], window: number[]) {
  return [
    ...baseline.map((theta, i) => ({ date: addDays(START, i), theta })),
    ...window.map((theta, i) => ({ date: addDays(TODAY, -i - 1), theta })),
  ];
}
const sampleSd = (xs: number[]) => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length;
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
};

describe("sustained decline", () => {
  const flat = [0, 0, 0, 0, 0, 0]; // SD 0, so the 0.3 floor is used
  it("fires just past 1.0 SD below the baseline and not just short of it", () => {
    expect(checkDecline({ today: TODAY, thetas: history(flat, Array(8).fill(-0.31)) })?.rule).toBe("decline");
    expect(checkDecline({ today: TODAY, thetas: history(flat, Array(8).fill(-0.29)) })).toBeNull();
  });

  it("uses the baseline SD when it is larger than 0.3", () => {
    const wide = [-0.5, 0.5, -0.5, 0.5, -0.5, 0.5];
    const s = sampleSd(wide); // about 0.548
    expect(checkDecline({ today: TODAY, thetas: history(wide, Array(8).fill(-s - 0.01)) })).not.toBeNull();
    expect(checkDecline({ today: TODAY, thetas: history(wide, Array(8).fill(-s + 0.01)) })).toBeNull();
  });

  it("needs at least 8 sessions in the 30-day window", () => {
    expect(checkDecline({ today: TODAY, thetas: history(flat, Array(8).fill(-1)) })).not.toBeNull();
    expect(checkDecline({ today: TODAY, thetas: history(flat, Array(7).fill(-1)) })).toBeNull();
  });

  it("ignores sessions older than 30 days in the window", () => {
    const old = history(flat, []).concat(Array.from({ length: 8 }, (_, i) => ({ date: addDays(TODAY, -31 - i), theta: -1 })));
    expect(checkDecline({ today: TODAY, thetas: old })).toBeNull();
  });
});

describe("sudden voice change", () => {
  const baseJitter = [0.7, 0.8, 0.7, 0.8, 0.7, 0.8];
  const baseShimmer = [3.4, 3.5, 3.4, 3.5, 3.4, 3.5];
  const jitterLimit = 0.75 + TRIAGE.voice.sdsAbove * sampleSd(baseJitter);
  const shimmerLimit = 3.45 + TRIAGE.voice.sdsAbove * sampleSd(baseShimmer);
  const voice = (last: { j: number; s: number }[]) => [
    ...baseJitter.map((j, i) => ({ date: addDays(START, i), jitterPct: j, shimmerPct: baseShimmer[i] })),
    ...last.map((x, i) => ({ date: addDays(TODAY, -last.length + i), jitterPct: x.j, shimmerPct: x.s })),
  ];
  const normal = { j: 0.75, s: 3.45 };

  it("fires when jitter is just over 2.5 SDs above baseline in 2 of the last 3, and not just under", () => {
    expect(checkVoice({ voice: voice([normal, { j: jitterLimit + 0.001, s: 3.45 }, { j: jitterLimit + 0.001, s: 3.45 }]) })?.urgent).toBe(true);
    expect(checkVoice({ voice: voice([normal, { j: jitterLimit - 0.001, s: 3.45 }, { j: jitterLimit - 0.001, s: 3.45 }]) })).toBeNull();
  });

  it("shimmer alone counts too", () => {
    expect(checkVoice({ voice: voice([normal, { j: 0.75, s: shimmerLimit + 0.01 }, { j: 0.75, s: shimmerLimit + 0.01 }]) })).not.toBeNull();
    expect(checkVoice({ voice: voice([normal, { j: 0.75, s: shimmerLimit - 0.01 }, { j: 0.75, s: shimmerLimit - 0.01 }]) })).toBeNull();
  });

  it("needs 2 of the last 3: one high session is not enough", () => {
    const high = { j: jitterLimit + 1, s: 3.45 };
    expect(checkVoice({ voice: voice([high, normal, high]) })).not.toBeNull();
    expect(checkVoice({ voice: voice([high, normal, normal]) })).toBeNull();
  });
});

describe("below cut-off", () => {
  const checks = (...totals: number[]) => totals.map((total, i) => ({ date: addDays(TODAY, -7 * (totals.length - i)), total }));
  it("0 to 6 years: two checks at 24 fire; 24 then 25 does not", () => {
    expect(checkBelowCutoff({ schooling: "0-6", checks: checks(26, 24, 24) })?.ashaColour).toBe("blue");
    expect(checkBelowCutoff({ schooling: "0-6", checks: checks(24, 24, 25) })).toBeNull();
    expect(checkBelowCutoff({ schooling: "0-6", checks: checks(24, 25, 24) })).toBeNull();
  });
  it("7 years or more: two checks at 22 fire; 23 does not", () => {
    expect(checkBelowCutoff({ schooling: "7+", checks: checks(22, 22) })).not.toBeNull();
    expect(checkBelowCutoff({ schooling: "7+", checks: checks(22, 23) })).toBeNull();
  });
  it("one check is not enough", () => {
    expect(checkBelowCutoff({ schooling: "0-6", checks: checks(10) })).toBeNull();
  });
});

describe("not playing", () => {
  it("fires after 5 days with no session, not after 4", () => {
    expect(checkNotPlaying({ today: TODAY, sessionDates: [addDays(TODAY, -5)] })?.audience).toEqual(["family"]);
    expect(checkNotPlaying({ today: TODAY, sessionDates: [addDays(TODAY, -4)] })).toBeNull();
  });
  it("stays quiet for someone who has never played", () => {
    expect(checkNotPlaying({ today: TODAY, sessionDates: [] })).toBeNull();
  });
  it("never goes to the ASHA", () => {
    const f = checkNotPlaying({ today: TODAY, sessionDates: [addDays(TODAY, -9)] })!;
    expect(f.audience).not.toContain("asha");
    expect(f.ashaColour).toBeNull();
  });
});

describe("all rules together", () => {
  it("a steady person raises nothing", () => {
    const thetas = Array.from({ length: 60 }, (_, i) => ({ date: addDays(TODAY, -60 + i), theta: 0.2 + (i % 3) * 0.05 }));
    const findings = triage({
      today: TODAY,
      schooling: "0-6",
      thetas,
      voice: thetas.map((t, i) => ({ date: t.date, jitterPct: 0.7 + (i % 2) * 0.1, shimmerPct: 3.4 + (i % 2) * 0.1 })),
      checks: [{ date: addDays(TODAY, -14), total: 27 }, { date: addDays(TODAY, -7), total: 28 }],
      sessionDates: thetas.map((t) => t.date),
    });
    expect(findings).toEqual([]);
  });
});
