import type { MemoryItem } from "./item";

export interface RecallScore {
  /** Targets the person chose. */
  hits: number;
  /** Distractors the person chose. Recorded, never subtracted from the RUDAS-style score. */
  falseSelections: number;
  /** RUDAS-style points: 2 per target chosen, out of 8. */
  score: number;
  /** For the adaptive engine: (hits - false selections) / 4, never below 0. Tapping everything gives 0. */
  correct: number;
}

/** Game 1 scoring (01_BUILD_SPEC section 8, game 1). */
export function scoreRecall(item: MemoryItem, selected: string[]): RecallScore {
  const targets = new Set(item.targets);
  const unique = [...new Set(selected)];
  const hits = unique.filter((id) => targets.has(id)).length;
  const falseSelections = unique.length - hits;
  return {
    hits,
    falseSelections,
    score: 2 * hits,
    correct: Math.max(0, (hits - falseSelections) / item.targets.length),
  };
}
