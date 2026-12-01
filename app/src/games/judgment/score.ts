import type { ScenarioOption } from "@/pack/types";

export interface JudgmentPick {
  kind: ScenarioOption["kind"];
  /** Chosen only after the single "anything else?" prompt. */
  afterPrompt: boolean;
}

export interface JudgmentScore {
  /** RUDAS-style points out of 4. */
  score: number;
  keyPoints: number;
  extraPoints: number;
  unsafeChosen: boolean;
  /** For the adaptive engine: score / 4, at most 0.5 when an unsafe option was chosen. */
  correct: number;
}

/**
 * Game 5 scoring, the same as RUDAS (01_BUILD_SPEC section 8, game 5):
 * the main safe action ("key") is 2 points unprompted or 1 after the prompt; any additional safe action
 * ("extra") is 2 unprompted or 1 after the prompt. Unsafe choices take nothing away but are recorded.
 */
export function scoreJudgment(picks: JudgmentPick[]): JudgmentScore {
  const key = picks.filter((p) => p.kind === "key");
  const extra = picks.filter((p) => p.kind === "extra");
  const keyPoints = key.length === 0 ? 0 : key.some((p) => !p.afterPrompt) ? 2 : 1;
  const extraPoints = extra.length === 0 ? 0 : extra.some((p) => !p.afterPrompt) ? 2 : 1;
  const unsafeChosen = picks.some((p) => p.kind === "unsafe");
  const score = keyPoints + extraPoints;
  return { score, keyPoints, extraPoints, unsafeChosen, correct: Math.min(score / 4, unsafeChosen ? 0.5 : 1) };
}

/** The single prompt is asked only when exactly one safe action was chosen. */
export function needsPrompt(picks: JudgmentPick[]): boolean {
  return picks.filter((p) => p.kind !== "unsafe").length === 1;
}
