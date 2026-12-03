// Adaptive item choice (01_BUILD_SPEC section 9.1).

import type { BankItem } from "./bank";
import { fisherInfo, p3pl } from "./model";

/** Never pick an item the patient is more likely to fail than pass. */
export const MIN_SUCCESS_P = 0.5;
/** A domain stops after this many items in a normal session. */
export const MAX_ITEMS_PER_DOMAIN = 3;

/**
 * Among unused practice items in the domain, the one with the highest Fisher information at theta whose
 * P(theta) is at least 0.5. If every unused item is too hard, the easiest unused one. If every item has been
 * used, the whole practice list is open again. Ties keep bank order, so the choice is repeatable.
 */
export function selectItem(items: BankItem[], theta: number, used: Iterable<string> = []): BankItem | null {
  const practice = items.filter((i) => !i.scored);
  if (!practice.length) return items[0] ?? null;
  const usedSet = new Set(used);
  const unused = practice.filter((i) => !usedSet.has(i.id));
  const pool = unused.length ? unused : practice;
  const kind = pool.filter((i) => p3pl(theta, i) >= MIN_SUCCESS_P);
  if (!kind.length) return pool.reduce((best, i) => (p3pl(theta, i) > p3pl(theta, best) ? i : best));
  return kind.reduce((best, i) => (fisherInfo(theta, i) > fisherInfo(theta, best) ? i : best));
}

/** The weekly check's fixed item for the domain (always given first in a check), or null. */
export function scoredItem(items: BankItem[]): BankItem | null {
  return items.find((i) => i.scored) ?? null;
}
