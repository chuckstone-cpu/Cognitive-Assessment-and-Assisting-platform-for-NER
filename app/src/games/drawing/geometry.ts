// Dot-grid geometry for game 4. Dots are addressed as [column, row] from the top-left (0,0) of a 4 x 4 grid.

export type Dot = [number, number];
export type Line = [Dot, Dot];

export const GRID = 4;

const key = ([c, r]: Dot) => `${c},${r}`;

function gcd(a: number, b: number): number {
  return b === 0 ? Math.abs(a) : gcd(b, a % b);
}

/**
 * Breaks a line into its elementary pieces between neighbouring grid dots on it. A line drawn from (0,1) to
 * (2,1) passes over (1,1), so it becomes (0,1)-(1,1) and (1,1)-(2,1). Pieces are undirected.
 */
export function pieces([a, b]: Line): string[] {
  const dc = b[0] - a[0];
  const dr = b[1] - a[1];
  const steps = gcd(dc, dr);
  if (steps === 0) return [];
  const out: string[] = [];
  for (let i = 0; i < steps; i++) {
    const p: Dot = [a[0] + (dc / steps) * i, a[1] + (dr / steps) * i];
    const q: Dot = [a[0] + (dc / steps) * (i + 1), a[1] + (dr / steps) * (i + 1)];
    out.push([key(p), key(q)].sort().join("-"));
  }
  return out;
}

/** The set of elementary pieces covered by a drawing. */
export function coverage(lines: Line[]): Set<string> {
  const s = new Set<string>();
  for (const l of lines) for (const p of pieces(l)) s.add(p);
  return s;
}

/** A target line is present if every piece of it was drawn, as one line or in parts. Extra lines do no harm. */
export function hasLine(drawn: Set<string>, line: Line): boolean {
  return pieces(line).every((p) => drawn.has(p));
}

const L = (a: Dot, b: Dot): Line => [a, b];

// The scored cube (01_BUILD_SPEC section 8, game 4).
export const CUBE = {
  front: [L([0, 1], [2, 1]), L([2, 1], [2, 3]), L([2, 3], [0, 3]), L([0, 3], [0, 1])],
  back: [L([1, 0], [3, 0]), L([3, 0], [3, 2]), L([3, 2], [1, 2]), L([1, 2], [1, 0])],
  connectors: [L([0, 1], [1, 0]), L([2, 1], [3, 0]), L([2, 3], [3, 2]), L([0, 3], [1, 2])],
  external: [L([0, 1], [1, 0]), L([1, 0], [3, 0]), L([3, 0], [3, 2]), L([3, 2], [2, 3]), L([2, 3], [0, 3]), L([0, 3], [0, 1])],
  internal: [L([0, 1], [2, 1]), L([2, 1], [2, 3]), L([2, 1], [3, 0]), L([1, 0], [1, 2]), L([1, 2], [3, 2]), L([1, 2], [0, 3])],
};

export interface CubeScore {
  square: boolean;
  internal: boolean;
  external: boolean;
  /** Out of 3: one point each for a complete square, all six internal lines, all six external lines. */
  score: number;
}

export function scoreCube(lines: Line[]): CubeScore {
  const drawn = coverage(lines);
  const all = (ls: Line[]) => ls.every((l) => hasLine(drawn, l));
  const square = all(CUBE.front) || all(CUBE.back);
  const internal = all(CUBE.internal);
  const external = all(CUBE.external);
  return { square, internal, external, score: Number(square) + Number(internal) + Number(external) };
}

export interface Pattern {
  id: string;
  lines: Line[];
  /** The scored RUDAS item. */
  scored?: boolean;
  /** Difficulty band for the adaptive engine (placeholder, not calibrated). */
  band: "easy" | "medium" | "hard";
}

const square = (x0: number, y0: number, x1: number, y1: number): Line[] => [
  L([x0, y0], [x1, y0]),
  L([x1, y0], [x1, y1]),
  L([x1, y1], [x0, y1]),
  L([x0, y1], [x0, y0]),
];

/** Easier and harder patterns for practice, and the cube (section 8, game 4). Only the cube counts towards the 30. */
export const PATTERNS: Pattern[] = [
  { band: "easy", id: "square", lines: square(0, 0, 3, 3) },
  { band: "easy", id: "squareDiagonal", lines: [...square(0, 0, 3, 3), L([0, 0], [3, 3])] },
  { band: "medium", id: "house", lines: [...square(0, 1, 2, 3), L([0, 1], [1, 0]), L([1, 0], [2, 1])] },
  { band: "medium", id: "diamondInSquare", lines: [...square(0, 0, 2, 2), L([1, 0], [2, 1]), L([2, 1], [1, 2]), L([1, 2], [0, 1]), L([0, 1], [1, 0])] },
  { band: "medium", id: "cube", lines: [...CUBE.front, ...CUBE.back, ...CUBE.connectors], scored: true },
  { band: "hard", id: "cubePlusSquare", lines: [...CUBE.front, ...CUBE.back, ...CUBE.connectors, ...square(1, 1, 3, 3)] },
];

/** Share of the pattern's lines that are present (for practice patterns; the cube uses scoreCube). */
export function patternCoverage(pattern: Pattern, lines: Line[]): number {
  const drawn = coverage(lines);
  const present = pattern.lines.filter((l) => hasLine(drawn, l)).length;
  return pattern.lines.length ? present / pattern.lines.length : 0;
}
