import { describe, expect, it } from "vitest";
import {
  BAND_PARAMS,
  GRID,
  GUESS_OPEN,
  eap,
  fisherInfo,
  guessForTiles,
  makeItem,
  p3pl,
  priorFrom,
  rtBaseline,
  selectItem,
  STANDARD_PRIOR,
  timeWeightedCredit,
  updateDomain,
  type BankItem,
  type Response,
} from "./index";

const medium = makeItem("memory", "m", "medium", 0.25);
const easy = makeItem("memory", "e", "easy", 0.25);
const hard = makeItem("memory", "h", "hard", 0.25);

describe("3PL model", () => {
  it("has the 81-point grid from -4 to 4", () => {
    expect(GRID.length).toBe(81);
    expect(GRID[0]).toBe(-4);
    expect(GRID[80]).toBe(4);
    expect(GRID[40]).toBe(0);
  });

  it("gives c + (1 - c) / 2 when theta equals b, and tends to c and 1 at the ends", () => {
    expect(p3pl(0, medium)).toBeCloseTo(0.625, 6);
    expect(p3pl(-10, medium)).toBeCloseTo(0.25, 3);
    expect(p3pl(10, medium)).toBeCloseTo(1, 3);
  });

  it("uses the placeholder bands and guessing values from section 9.1", () => {
    expect(BAND_PARAMS).toEqual({ easy: { a: 1, b: -1.5 }, medium: { a: 1.2, b: 0 }, hard: { a: 1.4, b: 1.5 } });
    expect(guessForTiles(4)).toBe(0.25);
    expect(GUESS_OPEN).toBe(0.05);
  });

  it("Fisher information is highest near the item's difficulty", () => {
    const open = makeItem("drawing", "d", "medium", 0.05);
    expect(fisherInfo(0.1, open)).toBeGreaterThan(fisherInfo(2, open));
    expect(fisherInfo(0.1, open)).toBeGreaterThan(fisherInfo(-2, open));
  });
});

describe("EAP estimate", () => {
  it("is the prior mean with no responses", () => {
    const est = eap(STANDARD_PRIOR, []);
    expect(est.theta).toBeCloseTo(0, 6);
    expect(est.se).toBeCloseTo(1, 1);
  });

  it("rises after correct answers and falls after incorrect ones", () => {
    const start = eap(STANDARD_PRIOR, []).theta;
    const up = eap(STANDARD_PRIOR, [{ item: medium, u: 1 }]).theta;
    const down = eap(STANDARD_PRIOR, [{ item: medium, u: 0 }]).theta;
    expect(up).toBeGreaterThan(start);
    expect(down).toBeLessThan(start);
    const upMore = eap(STANDARD_PRIOR, [{ item: medium, u: 1 }, { item: medium, u: 1 }]).theta;
    expect(upMore).toBeGreaterThan(up);
  });

  it("standard error shrinks with more items", () => {
    const ses: number[] = [];
    const responses: Response[] = [];
    for (let n = 0; n <= 8; n++) {
      ses.push(eap(STANDARD_PRIOR, responses).se);
      responses.push({ item: n % 2 ? medium : easy, u: n % 3 === 2 ? 0 : 1 });
    }
    for (let i = 1; i < ses.length; i++) expect(ses[i]).toBeLessThan(ses[i - 1]);
  });

  it("partial credit lands between wrong and right", () => {
    const wrong = eap(STANDARD_PRIOR, [{ item: medium, u: 0 }]).theta;
    const half = eap(STANDARD_PRIOR, [{ item: medium, u: 0.5 }]).theta;
    const right = eap(STANDARD_PRIOR, [{ item: medium, u: 1 }]).theta;
    expect(half).toBeGreaterThan(wrong);
    expect(half).toBeLessThan(right);
  });

  it("widens a previous posterior to SD at least 0.5 when it becomes the next prior", () => {
    expect(priorFrom({ theta: 0.8, se: 0.2 })).toEqual({ mean: 0.8, sd: 0.5 });
    expect(priorFrom({ theta: -0.3, se: 0.9 })).toEqual({ mean: -0.3, sd: 0.9 });
    expect(priorFrom(null)).toEqual(STANDARD_PRIOR);
  });
});

describe("time weighting", () => {
  it("keeps full credit up to 1.5 x baseline, half from 3 x, linear between; wrong stays 0", () => {
    expect(timeWeightedCredit(1, 1000, 1000)).toBe(1);
    expect(timeWeightedCredit(1, 1500, 1000)).toBe(1);
    expect(timeWeightedCredit(1, 2250, 1000)).toBeCloseTo(0.75, 6);
    expect(timeWeightedCredit(1, 3000, 1000)).toBe(0.5);
    expect(timeWeightedCredit(1, 9000, 1000)).toBe(0.5);
    expect(timeWeightedCredit(0, 9000, 1000)).toBe(0);
    expect(timeWeightedCredit(1, 9000, null)).toBe(1);
  });

  it("slow-but-correct lowers the estimate relative to fast-and-correct", () => {
    const baseline = 3000;
    const fast = updateDomain(null, [{ item: medium, correct: 1, responseTimeMs: 2500 }], baseline);
    const slow = updateDomain(null, [{ item: medium, correct: 1, responseTimeMs: 10_000 }], baseline);
    expect(slow.theta).toBeLessThan(fast.theta);
  });

  it("takes the median of the first 10 sessions as the baseline, and needs at least 3", () => {
    expect(rtBaseline([3000, 1000])).toBeNull();
    expect(rtBaseline([3000, 1000, 2000])).toBe(2000);
    expect(rtBaseline([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 1000, 1000])).toBe(5.5);
  });
});

describe("item selection", () => {
  const bank: BankItem[] = [easy, medium, hard];

  it("picks the medium item at theta 0", () => {
    expect(selectItem(bank, 0)?.band).toBe("medium");
    const open = [makeItem("drawing", "e", "easy", 0.05), makeItem("drawing", "m", "medium", 0.05), makeItem("drawing", "h", "hard", 0.05)];
    expect(selectItem(open, 0)?.band).toBe("medium");
  });

  it("moves to harder items for a strong patient and easier ones for a weak patient", () => {
    expect(selectItem(bank, 2.5)?.band).toBe("hard");
    expect(selectItem(bank, -2)?.band).toBe("easy");
  });

  it("never picks an item with P below 0.5 when another is available", () => {
    for (const theta of [-3, -1, 0, 1, 3]) {
      const item = selectItem(bank, theta)!;
      const someoneKind = bank.some((i) => p3pl(theta, i) >= 0.5);
      if (someoneKind) expect(p3pl(theta, item)).toBeGreaterThanOrEqual(0.5);
    }
  });

  it("skips used items, and never picks the scored check item for practice", () => {
    const scored = makeItem("memory", "check", "medium", 0.25, true);
    expect(selectItem([scored, easy, medium], 0, ["m"])?.id).toBe("e");
    expect(selectItem([scored, easy, medium], 0)?.id).toBe("m");
  });
});

describe("scripted runs of 20 answers", () => {
  // A bank with twenty items in each band, so a band never runs out of unused items in 20 answers.
  const big: BankItem[] = (["easy", "medium", "hard"] as const).flatMap((band) =>
    Array.from({ length: 20 }, (_, i) => makeItem("memory", `${band}${i}`, band, 0.25)),
  );

  function run(rightUnless: (n: number) => boolean) {
    let est = { theta: 0, se: 1 };
    const used: string[] = [];
    const responses: Response[] = [];
    for (let n = 0; n < 20; n++) {
      const item = selectItem(big, est.theta, used)!;
      used.push(item.id);
      responses.push({ item, u: rightUnless(n) ? 1 : 0 });
      est = eap(STANDARD_PRIOR, responses);
    }
    return est;
  }

  it("20 mostly-correct answers end with theta above 1", () => {
    const est = run((n) => n % 7 !== 3); // 17 right, 3 wrong
    expect(est.theta).toBeGreaterThan(1);
  });

  it("20 mostly-wrong answers end with theta below -1", () => {
    const est = run((n) => n % 7 === 3); // 3 right, 17 wrong
    expect(est.theta).toBeLessThan(-1);
  });
});
