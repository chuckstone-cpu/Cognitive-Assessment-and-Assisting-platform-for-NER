import { describe, expect, it } from "vitest";
import { CUTOFFS, DOMAIN_MAX, MAX_TOTAL, cutoffFor, isBelowCutoff, rudasTotal, screen, sessionTotal } from "./index";

const full = { memory: 8, body: 5, praxis: 2, drawing: 3, judgment: 4, language: 8 };

describe("RUDAS-style total", () => {
  it("domain maxima sum to 30", () => {
    expect(Object.values(DOMAIN_MAX).reduce((a, b) => a + b, 0)).toBe(MAX_TOTAL);
    expect(rudasTotal(full)).toBe(30);
  });

  it("sums six domain scores, clamped to each domain's range", () => {
    expect(rudasTotal({ ...full, memory: 4, drawing: 1 })).toBe(24);
    expect(rudasTotal({ ...full, praxis: 9, body: -2 })).toBe(25);
  });

  it("is null unless all six domains have a score", () => {
    expect(rudasTotal({ ...full, drawing: null })).toBeNull();
    const { language: _omit, ...five } = full;
    expect(rudasTotal(five)).toBeNull();
  });

  it("only the weekly check has a total; practice does not", () => {
    expect(sessionTotal("check", full)).toBe(30);
    expect(sessionTotal("practice", full)).toBeNull();
  });
});

describe("cut-offs at the boundary values", () => {
  it("the cut-offs are 24 (0 to 6 years) and 22 (7 years or more), set in one file", () => {
    expect(CUTOFFS).toEqual({ "0-6": 24, "7+": 22 });
    expect(cutoffFor("0-6")).toBe(24);
    expect(cutoffFor("7+")).toBe(22);
  });

  it("0 to 6 years: 24 is flagged, 25 is not", () => {
    expect(screen(23, "0-6").flagged).toBe(true);
    expect(screen(24, "0-6").flagged).toBe(true);
    expect(screen(25, "0-6").flagged).toBe(false);
    expect(isBelowCutoff(24, "0-6")).toBe(true);
    expect(isBelowCutoff(25, "0-6")).toBe(false);
  });

  it("7 years or more: 22 is flagged, 23 is not", () => {
    expect(screen(21, "7+").flagged).toBe(true);
    expect(screen(22, "7+").flagged).toBe(true);
    expect(screen(23, "7+").flagged).toBe(false);
    expect(isBelowCutoff(22, "7+")).toBe(true);
    expect(isBelowCutoff(23, "7+")).toBe(false);
  });

  it("the same score can be flagged for one band and not the other", () => {
    expect(screen(23, "0-6")).toEqual({ total: 23, max: 30, cutoff: 24, flagged: true });
    expect(screen(23, "7+")).toEqual({ total: 23, max: 30, cutoff: 22, flagged: false });
  });
});
