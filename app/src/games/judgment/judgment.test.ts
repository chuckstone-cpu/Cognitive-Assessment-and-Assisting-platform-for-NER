import { describe, expect, it } from "vitest";
import { defaultPack } from "@/pack";
import { needsPrompt, scoreJudgment, type JudgmentPick } from "./score";

const key = (afterPrompt = false): JudgmentPick => ({ kind: "key", afterPrompt });
const extra = (afterPrompt = false): JudgmentPick => ({ kind: "extra", afterPrompt });
const unsafe = (afterPrompt = false): JudgmentPick => ({ kind: "unsafe", afterPrompt });

describe("judgment scoring (J1 worked cases from task A7)", () => {
  it("key + extra, unprompted = 4", () => {
    expect(needsPrompt([key(), extra()])).toBe(false);
    expect(scoreJudgment([key(), extra()])).toMatchObject({ score: 4, correct: 1 });
  });
  it("key only, then extra after the prompt = 3", () => {
    expect(needsPrompt([key()])).toBe(true);
    expect(scoreJudgment([key(), extra(true)])).toMatchObject({ score: 3, keyPoints: 2, extraPoints: 1 });
  });
  it("extra only (nothing added after the prompt) = 2", () => {
    expect(needsPrompt([extra()])).toBe(true);
    expect(scoreJudgment([extra()])).toMatchObject({ score: 2, keyPoints: 0, extraPoints: 2 });
  });
  it("unsafe only = 0, and no prompt is asked", () => {
    expect(needsPrompt([unsafe()])).toBe(false);
    expect(scoreJudgment([unsafe()])).toMatchObject({ score: 0, unsafeChosen: true, correct: 0 });
  });
});

describe("judgment scoring, other cases", () => {
  it("key only after the prompt is 1", () => {
    expect(scoreJudgment([extra(), key(true)])).toMatchObject({ score: 3, keyPoints: 1, extraPoints: 2 });
  });
  it("two extras count once", () => {
    expect(scoreJudgment([key(), extra(), extra()]).score).toBe(4);
  });
  it("an unsafe choice keeps the points but caps correct at 0.5", () => {
    expect(scoreJudgment([key(), extra(), unsafe()])).toMatchObject({ score: 4, correct: 0.5 });
  });
  it("nothing chosen is 0", () => {
    expect(scoreJudgment([])).toMatchObject({ score: 0, correct: 0 });
  });
});

describe("judgment scenarios in the pack", () => {
  const scenarios = defaultPack.judgmentScenarios;
  it("has J1 to J8, J1 scored, each with exactly one key action, at most four options", () => {
    expect(scenarios.map((s) => s.id)).toEqual(["J1", "J2", "J3", "J4", "J5", "J6", "J7", "J8"]);
    expect(scenarios.filter((s) => s.scored).map((s) => s.id)).toEqual(["J1"]);
    for (const s of scenarios) {
      expect(s.options.filter((o) => o.kind === "key")).toHaveLength(1);
      expect(s.options.length).toBeLessThanOrEqual(4);
      expect(defaultPack.assets[s.photo]).toBeDefined();
    }
  });
});
