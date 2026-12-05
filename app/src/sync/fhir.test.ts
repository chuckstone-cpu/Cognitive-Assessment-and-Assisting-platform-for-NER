import { describe, expect, it } from "vitest";
import { buildFhirBundle, flagSentence, sessionIdOf, type FhirInput } from "./fhir";

const input: FhirInput = {
  patient: { id: "p1", name: { en: "Test Person" }, sex: "female", birthYear: 1954, district: "Majuli", abha: "12-3456-7890-1234", schooling: "0-6" },
  stateName: "Test State",
  session: { id: "p1-2026-12-01-abc", date: "2026-12-01", kind: "check", total: 23, domains: { memory: { score: 4 }, body: { score: 4 }, praxis: { score: 2 }, drawing: { score: 2 }, judgment: { score: 3 }, language: { score: 8 } } },
  abilities: ["memory", "body", "praxis", "drawing", "judgment", "language"].map((domain, i) => ({ domain, theta: i / 10, se: 0.4 })),
  acoustic: { f0SdSemitones: 2.4, jitterPct: 0.8, shimmerPct: 3.5, hnrDb: 16, pauseCount: 6, pauseMeanS: 0.6, pauseTotalS: 3.6, articulationRate: 3.1 },
  consent: { id: "c1", at: "2026-11-01T10:00:00", action: "grant", scopes: { games: true, voice: true, camera: false, share: true, research: false }, hash: "ab".repeat(32) },
  guardianName: "Guardian Name",
  clinicName: "Test health centre",
  disclaimer: "Screening aid. Not a diagnosis.",
  generatedAt: "2026-12-02T09:00:00",
};

const REQUIRED: Record<string, string[]> = {
  Patient: ["identifier", "name", "gender", "birthDate", "address"],
  Observation: ["status", "code", "subject", "effectiveDateTime"],
  DiagnosticReport: ["status", "code", "subject", "result", "conclusion"],
  Consent: ["status", "scope", "category", "patient", "policyRule", "provision"],
};

/** Every { reference: "..." } anywhere inside a value. */
function references(v: unknown, out: string[] = []): string[] {
  if (Array.isArray(v)) v.forEach((x) => references(x, out));
  else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) {
      if (k === "reference" && typeof x === "string") out.push(x);
      else references(x, out);
    }
  }
  return out;
}

describe("FHIR R4 bundle (section 10.4)", () => {
  const bundle = buildFhirBundle(input);
  const types = bundle.entry.map((e) => e.resource.resourceType);

  it("is a collection with the expected resource types", () => {
    expect(bundle.resourceType).toBe("Bundle");
    expect(bundle.type).toBe("collection");
    expect(types.filter((t) => t === "Patient")).toHaveLength(1);
    expect(types.filter((t) => t === "DiagnosticReport")).toHaveLength(1);
    expect(types.filter((t) => t === "Consent")).toHaveLength(1);
    // 6 domain scores + total + 6 theta + 8 voice features.
    expect(types.filter((t) => t === "Observation")).toHaveLength(21);
  });

  it("has the required fields on every resource, and no empty arrays", () => {
    for (const { resource } of bundle.entry) {
      for (const field of REQUIRED[resource.resourceType] ?? []) expect(resource[field], `${resource.resourceType}.${field}`).toBeDefined();
      for (const v of Object.values(resource)) if (Array.isArray(v)) expect(v.length).toBeGreaterThan(0);
      // Observations carry a value, or components that do.
      if (resource.resourceType === "Observation") {
        const keys = Object.keys(resource);
        expect(keys.some((k) => k.startsWith("value")) || Array.isArray(resource.component)).toBe(true);
      }
    }
  });

  it("every reference resolves inside the bundle", () => {
    const urls = new Set(bundle.entry.map((e) => e.fullUrl));
    const refs = references(bundle);
    expect(refs.length).toBeGreaterThan(40);
    for (const r of refs) expect(urls.has(r), r).toBe(true);
    // The report points at every Observation.
    const report = bundle.entry.find((e) => e.resource.resourceType === "DiagnosticReport")!.resource as unknown as { result: { reference: string }[] };
    expect(report.result).toHaveLength(21);
  });

  it("claims no LOINC or SNOMED codes", () => {
    const text = JSON.stringify(bundle);
    expect(text).not.toMatch(/loinc\.org|snomed\.info/i);
  });

  it("uses the ABHA identifier system and UCUM units where they exist", () => {
    const patient = bundle.entry[0].resource as unknown as { identifier: { system: string; value: string }[] };
    expect(patient.identifier[0]).toEqual({ system: "https://healthid.ndhm.gov.in", value: "12-3456-7890-1234" });
    const text = JSON.stringify(bundle);
    for (const code of ['"code":"%"', '"code":"dB"', '"code":"s"']) expect(text).toContain(code);
  });

  it("the conclusion is the flag sentence plus the disclaimer, and the session id can be read back", () => {
    const report = bundle.entry.find((e) => e.resource.resourceType === "DiagnosticReport")!.resource as unknown as { conclusion: string };
    expect(report.conclusion).toBe(`${flagSentence(23, "0-6")} Screening aid. Not a diagnosis.`);
    expect(report.conclusion).toContain("at or below the cut-off of 24");
    expect(sessionIdOf(bundle)).toBe("p1-2026-12-01-abc");
  });

  it("a practice session has no score observations and says so", () => {
    const practice = buildFhirBundle({ ...input, session: { ...input.session!, kind: "practice", total: null, domains: {} } });
    const codes = practice.entry.map((e) => (e.resource.code as { text?: string } | undefined)?.text ?? "");
    expect(codes.some((c) => c.includes("total score"))).toBe(false);
    expect(JSON.stringify(practice)).toContain("daily practice only");
  });
});
