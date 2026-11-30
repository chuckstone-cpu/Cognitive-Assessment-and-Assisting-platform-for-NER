import { describe, expect, it } from "vitest";
import { memorySets } from "./sets";

describe("memory sets", () => {
  it("match 02_ASSAM_PACK section 5: six sets of four targets and four distractors, S1 scored", () => {
    expect(memorySets.map((s) => s.id)).toEqual(["S1", "S2", "S3", "S4", "S5", "S6"]);
    for (const s of memorySets) {
      expect(s.targets).toHaveLength(4);
      expect(s.distractors).toHaveLength(4);
      expect(s.targets.some((t) => s.distractors.includes(t))).toBe(false);
    }
    expect(memorySets.filter((s) => s.scored).map((s) => s.id)).toEqual(["S1"]);
  });
});
