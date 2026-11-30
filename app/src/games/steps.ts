import type { DotState } from "@/design";
import type { StepDef } from "./types";

// The fixed session order (01_BUILD_SPEC section 7.3, the RUDAS order). Memory recall comes after the four
// middle games, so there is a delay between learning the list and recalling it.
export const STEPS: StepDef[] = [
  { id: "memoryLearn", game: "memory", dot: 0, titleKey: "g1.title", introKey: "g1.learn", flower: false },
  { id: "body", game: "body", dot: 1, titleKey: "g2.title", introKey: "g2.intro", flower: true },
  { id: "praxis", game: "praxis", dot: 2, titleKey: "g3.title", introKey: "g3.watch", flower: true },
  { id: "drawing", game: "drawing", dot: 3, titleKey: "g4.title", introKey: "g4.instr", flower: true },
  { id: "judgment", game: "judgment", dot: 4, titleKey: "g5.title", introKey: "g5.intro", flower: true },
  { id: "memoryRecall", game: "memory", dot: 0, titleKey: "g1.title", introKey: "g1.recall", flower: true },
  { id: "language", game: "language", dot: 5, titleKey: "g6.title", introKey: "g6.instr", flower: true },
];

export type Phase = "intro" | "play" | "outro";

/**
 * The six dots for a point in the session. A step's dot is "current" while it runs and "done" at its outro.
 * The memory dot is done after learning, current again during recall, and done after recall.
 */
export function dotStates(stepIndex: number, phase: Phase): DotState[] {
  const finishedThrough = phase === "outro" ? stepIndex : stepIndex - 1;
  return Array.from({ length: 6 }, (_, dot) => {
    const running = STEPS[stepIndex].dot === dot && phase !== "outro";
    if (running) return "current";
    const finished = STEPS.some((s, i) => s.dot === dot && i <= finishedThrough);
    return finished ? "done" : "upcoming";
  });
}

/** Flowers earned once the given step has finished. */
export function flowersThrough(stepIndex: number): number {
  return STEPS.slice(0, stepIndex + 1).filter((s) => s.flower).length;
}
