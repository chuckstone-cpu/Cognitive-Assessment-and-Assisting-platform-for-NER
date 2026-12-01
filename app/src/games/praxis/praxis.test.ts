import { describe, expect, it } from "vitest";
import { drumMetrics, scoreDrum, type DrumTap } from "./metrics";

const seq = (pads: string, times: number[]): DrumTap[] => [...pads].map((p, i) => ({ pad: p === "L" ? "left" : "right", t: times[i] }));
const even = (n: number, gap: number) => Array.from({ length: n }, (_, i) => 1000 + i * gap);

describe("drum scoring (task A8)", () => {
  it("perfect alternation at a steady 100 bpm scores 2", () => {
    const m = drumMetrics(seq("LRLRLRLRLRLRLR", even(14, 600)));
    expect(m).toMatchObject({ taps: 14, alternation: 1, cv: 0, meanIntervalMs: 600 });
    expect(scoreDrum(m)).toBe(2);
  });

  it("sloppy alternation with an uneven beat scores 1", () => {
    const m = drumMetrics(seq("LRLLRLRR", [0, 500, 1300, 1700, 2600, 3000, 4100, 4500]));
    expect(m.taps).toBe(8);
    expect(m.alternation).toBeCloseTo(5 / 7, 3);
    expect(m.cv).toBeGreaterThan(0.25);
    expect(scoreDrum(m)).toBe(1);
  });

  it("one pad only scores 0", () => {
    const m = drumMetrics(seq("LLLLLLLLLLLL", even(12, 600)));
    expect(m.alternation).toBe(0);
    expect(scoreDrum(m)).toBe(0);
  });
});

describe("drum scoring edges", () => {
  it("good alternation but fewer than 10 taps is 1, not 2", () => {
    expect(scoreDrum(drumMetrics(seq("LRLRLRLR", even(8, 600))))).toBe(1);
  });
  it("good alternation but an irregular beat is 1", () => {
    expect(scoreDrum(drumMetrics(seq("LRLRLRLRLRLR", [0, 300, 1300, 1500, 2600, 2800, 4000, 4200, 5500, 5700, 7000, 7200])))).toBe(1);
  });
  it("two fingers at once count as two taps", () => {
    const m = drumMetrics([{ pad: "left", t: 100 }, { pad: "right", t: 100 }]);
    expect(m.taps).toBe(2);
  });
  it("no taps scores 0 without errors", () => {
    expect(scoreDrum(drumMetrics([]))).toBe(0);
  });
});
