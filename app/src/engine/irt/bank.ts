// PLACEHOLDER PARAMETERS - NOT CALIBRATED
// These item parameters are hand-set from the game difficulty bands (01_BUILD_SPEC section 9.1). They have not
// been fitted to any response data. Every screen that shows an ability keeps the UNCALIBRATED chip.

import type { ItemParams } from "./model";

export type Band = "easy" | "medium" | "hard";

/** Each game difficulty band maps to a difficulty b and a discrimination a. */
export const BAND_PARAMS: Record<Band, { a: number; b: number }> = {
  easy: { a: 1.0, b: -1.5 },
  medium: { a: 1.2, b: 0 },
  hard: { a: 1.4, b: 1.5 },
};

/** Pseudo-guessing for an open task (drawing, naming, copying a rhythm, following a command). */
export const GUESS_OPEN = 0.05;

/** Pseudo-guessing for picking among picture tiles: 4 tiles gives 0.25. */
export function guessForTiles(tiles: number): number {
  return tiles > 1 ? 1 / tiles : GUESS_OPEN;
}

export interface BankItem extends ItemParams {
  id: string;
  /** Which of the six domains the item measures. */
  domain: string;
  band: Band;
  /** The fixed RUDAS-style item for the weekly check. Never picked for practice. */
  scored?: boolean;
}

export function makeItem(domain: string, id: string, band: Band, c: number, scored = false): BankItem {
  return { id, domain, band, ...BAND_PARAMS[band], c, ...(scored ? { scored } : {}) };
}
