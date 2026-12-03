// Six-domain IRT: one 3PL ability per domain, estimated separately; overall ability is the mean of the six.
export { GRID, MIN_PRIOR_SD, STANDARD_PRIOR, eap, fisherInfo, p3pl, posterior, priorFrom, type Estimate, type ItemParams, type Prior, type Response } from "./model";
export { BASELINE_SESSIONS, MIN_BASELINE_SESSIONS, rtBaseline, timeWeightedCredit } from "./timing";
export { BAND_PARAMS, GUESS_OPEN, guessForTiles, makeItem, type Band, type BankItem } from "./bank";
export { MAX_ITEMS_PER_DOMAIN, MIN_SUCCESS_P, scoredItem, selectItem } from "./select";

import type { BankItem } from "./bank";
import { eap, priorFrom, type Estimate } from "./model";
import { timeWeightedCredit } from "./timing";

export interface ScoredResponse {
  item: BankItem;
  /** 0 to 1, from the game. */
  correct: number;
  responseTimeMs: number;
}

/** A domain's new estimate after a session: last session's estimate as the prior, time-weighted credit. */
export function updateDomain(previous: Estimate | null | undefined, responses: ScoredResponse[], baselineMs: number | null): Estimate {
  return eap(
    priorFrom(previous),
    responses.map((r) => ({ item: r.item, u: timeWeightedCredit(r.correct, r.responseTimeMs, baselineMs) })),
  );
}

/** Overall ability: the mean of the domain thetas. */
export function overallTheta(thetas: number[]): number {
  return thetas.length ? thetas.reduce((a, b) => a + b, 0) / thetas.length : 0;
}
