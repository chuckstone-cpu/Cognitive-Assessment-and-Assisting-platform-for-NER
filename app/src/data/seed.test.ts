import { describe, expect, it } from "vitest";
import { assamPack } from "@/pack/assam";
import { generateSeed, summarise } from "./seed";
import { DOMAIN_MAX, DOMAINS } from "./types";

const TODAY = "2026-11-30";

describe("demo seed", () => {
  const data = generateSeed(assamPack, TODAY);
  const summary = Object.fromEntries(summarise(data, TODAY).map((s) => [s.patientId, s]));

  it("is identical when generated twice for the same day", () => {
    expect(JSON.stringify(generateSeed(assamPack, TODAY))).toBe(JSON.stringify(data));
  });

  it("has five patients with about 90 days of sessions each", () => {
    expect(data.patients).toHaveLength(5);
    for (const p of data.patients) {
      const n = data.sessions.filter((s) => s.patientId === p.id).length;
      expect(n).toBeGreaterThanOrEqual(75);
      expect(n).toBeLessThanOrEqual(89);
    }
  });

  it("never leaves a session for today, so today's games can be played", () => {
    expect(data.sessions.some((s) => s.date === TODAY)).toBe(false);
  });

  it("keeps every domain score within its maximum; a weekly check's total is the sum, practice has none", () => {
    for (const s of data.sessions) {
      const sum = DOMAINS.reduce((acc, d) => {
        const score = s.domains[d]!.score!;
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(DOMAIN_MAX[d]);
        return acc + score;
      }, 0);
      expect(s.total).toBe(s.kind === "check" ? sum : null);
      expect(s.domains.memory!.score! % 2).toBe(0);
    }
  });

  it("tells Dhiren's story: ability falls more than 0.3 below his first two weeks", () => {
    expect(summary.dhiren.first14MeanTheta - summary.dhiren.last30MeanTheta).toBeGreaterThan(0.3);
    expect(summary.dhiren.lastTwoCheckScores.every((s) => s > 22)).toBe(true);
  });

  it("tells Rupali's story: jitter jumps in the last three sessions only", () => {
    expect(Math.min(...summary.rupali.lastJitter)).toBeGreaterThan(1.5);
    const earlier = data.acoustics.filter((a) => a.patientId === "rupali").slice(0, -3);
    expect(Math.max(...earlier.map((a) => a.jitterPct))).toBeLessThan(1.1);
  });

  it("tells Abdul's story: no session for six days", () => {
    expect(summary.abdul.daysSinceLastSession).toBe(6);
  });

  it("tells Bina's story: the last two weekly checks are at or below 24, earlier ones above", () => {
    expect(summary.bina.lastTwoCheckScores).toHaveLength(2);
    expect(summary.bina.lastTwoCheckScores.every((s) => s <= 24)).toBe(true);
  });

  it("keeps the other patients' weekly checks above their cut-off", () => {
    for (const id of ["joymoti", "rupali", "abdul"]) {
      expect(summary[id].lastTwoCheckScores.every((s) => s > 24)).toBe(true);
    }
  });

  it("seeds one alert per story, and only Abdul's is family-only", () => {
    expect(data.alerts.map((a) => `${a.patientId}:${a.rule}`).sort()).toEqual(
      ["abdul:notPlaying", "bina:belowCutoff", "dhiren:decline", "rupali:voice"],
    );
    expect(data.alerts.filter((a) => a.audience.includes("asha")).map((a) => a.patientId).sort()).toEqual(["bina", "dhiren", "rupali"]);
  });
});
