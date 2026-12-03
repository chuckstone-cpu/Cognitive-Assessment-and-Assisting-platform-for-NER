// Three-parameter logistic IRT with an EAP estimate on a grid (01_BUILD_SPEC section 9.1).
// Pure maths: no UI, no storage, no pack content.

export interface ItemParams {
  /** Discrimination. */
  a: number;
  /** Difficulty. */
  b: number;
  /** Pseudo-guessing: the chance of a right answer with no ability at all. */
  c: number;
}

/** A normal prior on ability. */
export interface Prior {
  mean: number;
  sd: number;
}

export interface Response {
  item: ItemParams;
  /** Credit from 0 to 1 (fractional credit allowed). */
  u: number;
}

export interface Estimate {
  theta: number;
  /** Posterior standard deviation, used as the standard error. */
  se: number;
}

export const GRID_MIN = -4;
export const GRID_MAX = 4;
export const GRID_STEP = 0.1;
/** Theta from -4 to 4 in steps of 0.1 (81 points). */
export const GRID: readonly number[] = Array.from({ length: Math.round((GRID_MAX - GRID_MIN) / GRID_STEP) + 1 }, (_, i) =>
  Math.round((GRID_MIN + i * GRID_STEP) * 10) / 10,
);

export const STANDARD_PRIOR: Prior = { mean: 0, sd: 1 };
/** A previous posterior used as the next prior is widened to at least this SD. */
export const MIN_PRIOR_SD = 0.5;

/** P_i(theta) = c + (1 - c) / (1 + exp(-a (theta - b))) */
export function p3pl(theta: number, { a, b, c }: ItemParams): number {
  return c + (1 - c) / (1 + Math.exp(-a * (theta - b)));
}

/** I_i(theta) = a^2 * ((P - c)^2 / (1 - c)^2) * ((1 - P) / P) */
export function fisherInfo(theta: number, item: ItemParams): number {
  const p = p3pl(theta, item);
  const { a, c } = item;
  return a * a * ((p - c) ** 2 / (1 - c) ** 2) * ((1 - p) / p);
}

/** The previous session's estimate as the next prior, with its SD widened to at least 0.5. */
export function priorFrom(previous: Estimate | null | undefined): Prior {
  if (!previous) return STANDARD_PRIOR;
  return { mean: previous.theta, sd: Math.max(previous.se, MIN_PRIOR_SD) };
}

/** Normalised posterior over GRID given a prior and responses. Likelihood for credit u: P^u (1 - P)^(1 - u). */
export function posterior(prior: Prior, responses: Response[]): number[] {
  const logs = GRID.map((theta) => {
    let log = -0.5 * ((theta - prior.mean) / prior.sd) ** 2;
    for (const { item, u } of responses) {
      const p = Math.min(1 - 1e-9, Math.max(1e-9, p3pl(theta, item)));
      const credit = Math.min(1, Math.max(0, u));
      log += credit * Math.log(p) + (1 - credit) * Math.log(1 - p);
    }
    return log;
  });
  const top = Math.max(...logs);
  const weights = logs.map((l) => Math.exp(l - top));
  const sum = weights.reduce((x, y) => x + y, 0);
  return weights.map((w) => w / sum);
}

/** Expected a posteriori: the posterior mean is the estimate, the posterior SD the standard error. */
export function eap(prior: Prior, responses: Response[]): Estimate {
  const post = posterior(prior, responses);
  const mean = post.reduce((acc, w, i) => acc + w * GRID[i], 0);
  const variance = post.reduce((acc, w, i) => acc + w * (GRID[i] - mean) ** 2, 0);
  return { theta: mean, se: Math.sqrt(variance) };
}
