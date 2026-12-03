// Game 5, Judgment: "Take care". RUDAS judgment, 4 points (01_BUILD_SPEC section 8).
import type { Rng } from "@/data/rng";
import type { Scenario } from "@/pack/types";

export const meta = { id: "judgment" as const, titleKey: "g5.title", maxScore: 4 };
export { Judgment as Play } from "./Judgment";
export { scoreJudgment as score, needsPrompt, type JudgmentPick, type JudgmentScore } from "./score";

/** Phase A choice, kept for debug views: the scored scenario for a check, a random other one otherwise. Live sessions use games/bank.ts. */
export function chooseScenario(scenarios: Scenario[], kind: "check" | "practice", rng: Rng): Scenario {
  const scored = scenarios.find((s) => s.scored) ?? scenarios[0];
  if (kind === "check") return scored;
  return rng.pick(scenarios.filter((s) => !s.scored));
}
