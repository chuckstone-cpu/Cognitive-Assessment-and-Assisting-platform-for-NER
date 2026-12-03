import { describe, expect, it } from "vitest";
import { defaultPack } from "@/pack";
import { buildBank, memoryForPlan, patternForPlan, planSession, scenarioForPlan } from "./bank";

const pack = defaultPack;
const bank = buildBank({ memorySets: pack.memorySets, scenarios: pack.judgmentScenarios, today: "2026-12-03" });

describe("adaptive bank", () => {
  it("has exactly one scored item per game", () => {
    for (const items of Object.values(bank)) expect(items.filter((i) => i.scored).length).toBe(1);
  });

  it("gives the fixed scored items in a weekly check", () => {
    const plan = planSession(bank, "check", {}, {});
    expect(memoryForPlan(pack.memorySets, plan).scored).toBe(true);
    expect(scenarioForPlan(pack.judgmentScenarios, plan).scored).toBe(true);
    expect(patternForPlan(plan).id).toBe("cube");
  });

  it("picks medium practice items at theta 0, easier ones for a weak patient and harder for a strong one", () => {
    const mid = planSession(bank, "practice", {}, {});
    expect(mid.memory.band).toBe("medium");
    expect(mid.drawing.band).toBe("medium");
    expect(mid.drawing.scored).toBeFalsy();
    const weak = planSession(bank, "practice", { memory: -2, drawing: -2, judgment: -2 }, {});
    expect([weak.memory.band, weak.drawing.band, weak.judgment.band]).toEqual(["easy", "easy", "easy"]);
    const strong = planSession(bank, "practice", { drawing: 2.5 }, {});
    expect(strong.drawing.band).toBe("hard");
  });

  it("skips recently used items", () => {
    const first = planSession(bank, "practice", {}, {});
    const next = planSession(bank, "practice", {}, { drawing: [first.drawing.id], judgment: [first.judgment.id] });
    expect(next.drawing.id).not.toBe(first.drawing.id);
    expect(next.judgment.id).not.toBe(first.judgment.id);
  });
});
