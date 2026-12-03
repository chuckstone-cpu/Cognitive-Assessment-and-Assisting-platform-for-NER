// The adaptive item bank for the six games (task B1). The parameters come from engine/irt/bank.ts
// (PLACEHOLDER PARAMETERS - NOT CALIBRATED); this file only says which game items exist and their band.
import { GUESS_OPEN, guessForTiles, makeItem, scoredItem, selectItem, type BankItem } from "@/engine/irt";
import type { GameId, MemorySet, Scenario } from "@/pack/types";
import { PATTERNS, type Pattern } from "./drawing/geometry";
import { memoryItemFromId, memoryItemId, weekIndex, type MemoryItem } from "./memory/item";

export type Bank = Record<GameId, BankItem[]>;
export type SessionPlan = Record<GameId, BankItem>;

/** Memory recall picks the four things from tiles: guessing as for 4 tiles. */
const MEMORY_GUESS = guessForTiles(4);

/** Judgment scenarios: 3 options is the easy band, 4 or more is medium (placeholder, not calibrated). */
export function scenarioBand(s: Scenario): BankItem["band"] {
  return s.options.length <= 3 ? "easy" : "medium";
}

/**
 * Every item the games can give today. Memory practice uses this week's practice list (so a list does not come
 * back within four weeks), at the easy or medium band; the hard band needs lists the pack does not have yet.
 * Body, praxis and language have one task each, so their bank is a single medium item.
 */
export function buildBank({ memorySets, scenarios, today }: { memorySets: MemorySet[]; scenarios: Scenario[]; today: string }): Bank {
  const scoredSet = memorySets.find((s) => s.scored) ?? memorySets[0];
  const practiceSets = memorySets.filter((s) => !s.scored);
  const weekSet = practiceSets.length ? practiceSets[weekIndex(today) % practiceSets.length] : scoredSet;
  return {
    memory: [
      makeItem("memory", memoryItemId(scoredSet.id, "medium"), "medium", MEMORY_GUESS, true),
      makeItem("memory", memoryItemId(weekSet.id, "easy"), "easy", MEMORY_GUESS),
      makeItem("memory", memoryItemId(weekSet.id, "medium"), "medium", MEMORY_GUESS),
    ],
    body: [makeItem("body", "body:commands", "medium", GUESS_OPEN, true)],
    praxis: [makeItem("praxis", "praxis:drum", "medium", GUESS_OPEN, true)],
    drawing: PATTERNS.map((p) => makeItem("drawing", `drawing:${p.id}`, p.band, GUESS_OPEN, !!p.scored)),
    judgment: scenarios.map((s) => makeItem("judgment", `judgment:${s.id}`, scenarioBand(s), guessForTiles(s.options.length), !!s.scored)),
    language: [makeItem("language", "language:animals", "medium", GUESS_OPEN, true)],
  };
}

/**
 * Today's item for each game. A weekly check gives the fixed scored item in every domain; daily practice picks
 * by Fisher information at the patient's current estimate, skipping items used in recent sessions.
 */
export function planSession(bank: Bank, kind: "check" | "practice", thetas: Partial<Record<GameId, number>>, recent: Partial<Record<GameId, string[]>>): SessionPlan {
  const plan = {} as SessionPlan;
  for (const game of Object.keys(bank) as GameId[]) {
    const items = bank[game];
    plan[game] = (kind === "check" ? scoredItem(items) : selectItem(items, thetas[game] ?? 0, recent[game] ?? [])) ?? items[0];
  }
  return plan;
}

export function memoryForPlan(sets: MemorySet[], plan: SessionPlan): MemoryItem {
  return memoryItemFromId(sets, plan.memory.id);
}

export function scenarioForPlan(scenarios: Scenario[], plan: SessionPlan): Scenario {
  const id = plan.judgment.id.split(":")[1];
  return scenarios.find((s) => s.id === id) ?? scenarios.find((s) => s.scored) ?? scenarios[0];
}

export function patternForPlan(plan: SessionPlan): Pattern {
  const id = plan.drawing.id.split(":")[1];
  return PATTERNS.find((p) => p.id === id) ?? PATTERNS.find((p) => p.scored)!;
}
