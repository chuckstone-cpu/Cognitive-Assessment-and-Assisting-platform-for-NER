import type { GameId } from "@/pack/types";
import type { DotState } from "@/design";

/** What every game step hands back (01_BUILD_SPEC section 8). */
export interface GameResult {
  /** 0 to 1, for the adaptive engine. */
  correct: number;
  responseTimeMs: number;
  /** True when a touch came before the instruction finished playing (rule A4). */
  answeredDuringSpeech?: boolean;
  helperAssisted?: boolean;
  raw: Record<string, unknown>;
}

/** The parts of a patient screen that the session runner owns (progress dots, Home, idle rest). */
export interface StepFrame {
  progress: { states: DotState[] };
  onHome: () => void;
  onIdleRest?: () => void;
  /** False while a rest or leave screen covers the step: its idle timers stop. */
  active: boolean;
}

export type StepId = "memoryLearn" | "body" | "praxis" | "drawing" | "judgment" | "memoryRecall" | "language";

export interface StepDef {
  id: StepId;
  game: GameId;
  /** Which of the six progress dots this step lights. The memory game's two parts share dot 0. */
  dot: number;
  titleKey: string;
  /** One-sentence instruction for the intro panel. */
  introKey: string;
  /** Whether finishing this step earns a flower. The learning half of the memory game does not. */
  flower: boolean;
}
