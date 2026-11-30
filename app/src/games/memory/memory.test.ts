import { describe, expect, it } from "vitest";
import { makeRng } from "@/data/rng";
import { defaultPack } from "@/pack";
import { chooseMemoryItem, fixedMemoryItem, weekIndex } from "./item";
import { scoreRecall } from "./score";

const memorySets = defaultPack.memorySets;

const S1 = fixedMemoryItem(memorySets, "S1"); // targets tea_cup, eggs, soap, jaggery

describe("memory recall scoring", () => {
  it("gives 2 points per target: all four is 8 and correct 1", () => {
    expect(scoreRecall(S1, ["tea_cup", "eggs", "soap", "jaggery"])).toEqual({ hits: 4, falseSelections: 0, score: 8, correct: 1 });
  });
  it("gives 6 for three targets", () => {
    expect(scoreRecall(S1, ["tea_cup", "eggs", "soap"])).toMatchObject({ hits: 3, score: 6, correct: 0.75 });
  });
  it("records false selections without subtracting them from the score, but lowers correct", () => {
    expect(scoreRecall(S1, ["tea_cup", "eggs", "rice"])).toEqual({ hits: 2, falseSelections: 1, score: 4, correct: 0.25 });
  });
  it("gives correct 0 to someone who taps all eight", () => {
    expect(scoreRecall(S1, [...S1.targets, ...S1.distractors])).toEqual({ hits: 4, falseSelections: 4, score: 8, correct: 0 });
  });
  it("gives 0 for nothing selected, and never goes below 0", () => {
    expect(scoreRecall(S1, [])).toEqual({ hits: 0, falseSelections: 0, score: 0, correct: 0 });
    expect(scoreRecall(S1, ["rice", "fish"]).correct).toBe(0);
  });
  it("counts a tile once even if it appears twice", () => {
    expect(scoreRecall(S1, ["tea_cup", "tea_cup"]).hits).toBe(1);
  });
});

describe("memory item choice", () => {
  it("uses S1 at medium difficulty for the weekly check", () => {
    const item = chooseMemoryItem(memorySets, { kind: "check", today: "2026-11-30", rng: makeRng(1) });
    expect(item).toMatchObject({ setId: "S1", band: "medium", scored: true });
    expect(item.targets).toEqual(["tea_cup", "eggs", "soap", "jaggery"]);
  });

  it("never uses S1 for practice, and does not repeat a list within four weeks", () => {
    const start = "2026-11-02";
    const sets: string[] = [];
    for (let w = 0; w < 12; w++) {
      const day = new Date(Date.parse(`${start}T12:00:00Z`) + w * 7 * 86_400_000).toISOString().slice(0, 10);
      sets.push(chooseMemoryItem(memorySets, { kind: "practice", today: day, rng: makeRng(w) }).setId);
    }
    expect(sets).not.toContain("S1");
    for (let i = 0; i + 4 <= sets.length; i++) expect(new Set(sets.slice(i, i + 4)).size).toBe(4);
  });

  it("keeps the same practice set for a whole week", () => {
    const monday = "2026-11-30";
    const week = weekIndex(monday);
    const days = Array.from({ length: 14 }, (_, i) => new Date(Date.parse(`${monday}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10));
    const sameWeek = days.filter((d) => weekIndex(d) === week);
    const ids = new Set(sameWeek.map((d) => chooseMemoryItem(memorySets, { kind: "practice", today: d, rng: makeRng(3) }).setId));
    expect(ids.size).toBe(1);
  });

  it("takes easy distractors from a different set, and medium ones from the same set", () => {
    let easy, medium;
    for (let seed = 0; seed < 50 && (!easy || !medium); seed++) {
      const item = chooseMemoryItem(memorySets, { kind: "practice", today: "2026-11-30", rng: makeRng(seed) });
      if (item.band === "easy") easy = item;
      else medium = item;
    }
    const set = memorySets.find((s) => s.id === easy!.setId)!;
    expect(easy!.distractors).toEqual(memorySets.find((s) => s.id === set.easyDistractorsFrom)!.distractors);
    expect(medium!.distractors).toEqual(set.distractors);
  });
});
