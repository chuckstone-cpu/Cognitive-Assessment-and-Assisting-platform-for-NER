// Game 4, Drawing: "the loom pattern". RUDAS visuoconstruction, 3 points (01_BUILD_SPEC section 8).
import type { Rng } from "@/data/rng";
import { PATTERNS, type Pattern } from "./geometry";

export const meta = { id: "drawing" as const, titleKey: "g4.title", maxScore: 3 };
export { Drawing as Play } from "./Drawing";
export { scoreCube as score, patternCoverage, coverage, hasLine, pieces, CUBE, PATTERNS, type CubeScore, type Dot, type Line, type Pattern } from "./geometry";

/** Phase A choice, kept for debug views: the cube for a check, a random pattern otherwise. Live sessions use games/bank.ts. */
export function choosePattern(kind: "check" | "practice", rng: Rng): Pattern {
  const cube = PATTERNS.find((p) => p.scored)!;
  return kind === "check" ? cube : rng.pick(PATTERNS);
}

export function patternById(id: string | null | undefined): Pattern {
  return PATTERNS.find((p) => p.id === id) ?? PATTERNS.find((p) => p.scored)!;
}
