import { describe, expect, it } from "vitest";
import { CUBE, coverage, hasLine, patternCoverage, PATTERNS, pieces, scoreCube, type Line } from "./geometry";

const cube = PATTERNS.find((p) => p.id === "cube")!;

describe("cube scoring (task A9)", () => {
  it("full cube = 3", () => {
    expect(scoreCube(cube.lines)).toEqual({ square: true, internal: true, external: true, score: 3 });
  });
  it("front square only = 1", () => {
    expect(scoreCube(CUBE.front)).toMatchObject({ square: true, internal: false, external: false, score: 1 });
  });
  it("back square only = 1", () => {
    expect(scoreCube(CUBE.back).score).toBe(1);
  });
  it("outline only (the six external lines) = 1", () => {
    expect(scoreCube(CUBE.external)).toMatchObject({ square: false, internal: false, external: true, score: 1 });
  });
  it("the six internal lines only = 1", () => {
    expect(scoreCube(CUBE.internal)).toMatchObject({ square: false, internal: true, external: false, score: 1 });
  });
  it("front square plus the outline = 2", () => {
    expect(scoreCube([...CUBE.front, ...CUBE.external])).toMatchObject({ square: true, external: true, internal: false, score: 2 });
  });
  it("cube missing one outline connector = 2 (square and internal lines, outline incomplete)", () => {
    expect(scoreCube([...CUBE.front, ...CUBE.back, ...CUBE.connectors.slice(1)])).toMatchObject({ square: true, internal: true, external: false, score: 2 });
  });
  it("nothing drawn = 0", () => {
    expect(scoreCube([]).score).toBe(0);
  });
  it("extra lines are allowed", () => {
    expect(scoreCube([...cube.lines, [[0, 0], [3, 3]]]).score).toBe(3);
  });
  it("lines are undirected", () => {
    const reversed = cube.lines.map(([a, b]) => [b, a] as Line);
    expect(scoreCube(reversed).score).toBe(3);
  });
});

describe("lines over a middle dot", () => {
  it("(0,1)-(2,1) is stored as drawn but split into two pieces for scoring", () => {
    expect(pieces([[0, 1], [2, 1]])).toEqual(["0,1-1,1", "1,1-2,1"]);
  });
  it("(0,1)-(2,1) counts as present when drawn as one line", () => {
    expect(hasLine(coverage([[[0, 1], [2, 1]]]), [[0, 1], [2, 1]])).toBe(true);
  });
  it("(0,1)-(2,1) counts as present when drawn as two halves", () => {
    expect(hasLine(coverage([[[0, 1], [1, 1]], [[2, 1], [1, 1]]]), [[0, 1], [2, 1]])).toBe(true);
  });
  it("half of it alone does not count", () => {
    expect(hasLine(coverage([[[0, 1], [1, 1]]]), [[0, 1], [2, 1]])).toBe(false);
  });
  it("a long diagonal is split at every dot it passes", () => {
    expect(pieces([[0, 0], [3, 3]])).toHaveLength(3);
  });
  it("a cube drawn entirely in short pieces still scores 3", () => {
    const short = cube.lines.flatMap(([a, b]): Line[] => {
      const dc = Math.sign(b[0] - a[0]);
      const dr = Math.sign(b[1] - a[1]);
      const out: Line[] = [];
      let p = a;
      while (p[0] !== b[0] || p[1] !== b[1]) {
        const q: [number, number] = [p[0] + dc, p[1] + dr];
        out.push([p, q]);
        p = q;
      }
      return out;
    });
    expect(scoreCube(short).score).toBe(3);
  });
});

describe("practice patterns", () => {
  it("each pattern is fully covered by its own lines and empty by nothing", () => {
    for (const p of PATTERNS) {
      expect(patternCoverage(p, p.lines)).toBe(1);
      expect(patternCoverage(p, [])).toBe(0);
    }
  });
  it("only the cube is scored", () => {
    expect(PATTERNS.filter((p) => p.scored).map((p) => p.id)).toEqual(["cube"]);
  });
});
