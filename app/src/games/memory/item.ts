import type { Rng } from "@/data/rng";
import type { MemorySet } from "@/pack/types";

/** One memory item: four things to learn and eight tiles to recall from. */
export interface MemoryItem {
  setId: string;
  band: "easy" | "medium";
  /** True for the scored weekly-check set. */
  scored: boolean;
  targets: string[];
  distractors: string[];
}

function daysSinceEpoch(dateKey: string): number {
  return Math.floor(Date.parse(`${dateKey}T12:00:00Z`) / 86_400_000);
}

/** Week number used to rotate the practice sets. */
export function weekIndex(dateKey: string): number {
  return Math.floor(daysSinceEpoch(dateKey) / 7);
}

/**
 * Phase A item choice (task A6). The weekly check always uses the scored set at medium difficulty.
 * Daily practice uses one practice set per week, in turn, so a list does not come back within four weeks;
 * the difficulty band is picked at random. Live sessions now use the adaptive bank (games/bank.ts); this is kept for tests.
 * Medium: distractors from the same set. Easy: distractors from a set of a different category.
 * The hard band (six things, twelve tiles) needs lists the pack does not have yet and is not offered.
 */
export function chooseMemoryItem(sets: MemorySet[], opts: { kind: "check" | "practice"; today: string; rng: Rng }): MemoryItem {
  const byId = new Map(sets.map((s) => [s.id, s]));
  const scoredSet = sets.find((s) => s.scored) ?? sets[0];
  if (opts.kind === "check") {
    return { setId: scoredSet.id, band: "medium", scored: true, targets: [...scoredSet.targets], distractors: [...scoredSet.distractors] };
  }
  const practice = sets.filter((s) => !s.scored);
  const set = practice[weekIndex(opts.today) % practice.length];
  const band = opts.rng.pick(["easy", "medium"] as const);
  const distractors = band === "easy" ? byId.get(set.easyDistractorsFrom)?.distractors ?? set.distractors : set.distractors;
  return { setId: set.id, band, scored: false, targets: [...set.targets], distractors: [...distractors] };
}

/** A fixed item for debug states and screenshots: the given set at medium difficulty. */
export function fixedMemoryItem(sets: MemorySet[], setId?: string | null): MemoryItem {
  const set = sets.find((s) => s.id === setId) ?? sets.find((s) => s.scored) ?? sets[0];
  return { setId: set.id, band: "medium", scored: !!set.scored, targets: [...set.targets], distractors: [...set.distractors] };
}

/** Item id for the adaptive bank: memory:<set>:<band>. */
export function memoryItemId(setId: string, band: MemoryItem["band"]): string {
  return `memory:${setId}:${band}`;
}

/** The memory item a bank item id stands for (task B1). Unknown ids fall back to the scored set at medium. */
export function memoryItemFromId(sets: MemorySet[], itemId: string): MemoryItem {
  const [, setId, rawBand] = itemId.split(":");
  const set = sets.find((s) => s.id === setId);
  if (!set) return fixedMemoryItem(sets);
  const band: MemoryItem["band"] = rawBand === "easy" ? "easy" : "medium";
  const easyFrom = sets.find((s) => s.id === set.easyDistractorsFrom);
  const distractors = band === "easy" ? easyFrom?.distractors ?? set.distractors : set.distractors;
  return { setId: set.id, band, scored: !!set.scored, targets: [...set.targets], distractors: [...distractors] };
}
