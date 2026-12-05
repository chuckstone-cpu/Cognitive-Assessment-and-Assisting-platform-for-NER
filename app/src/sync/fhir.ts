// FHIR R4 export (01_BUILD_SPEC section 10.4): a Bundle of type "collection" for one session of one patient.
// No LOINC or SNOMED codes are claimed: every measurement uses code.text and a local code system. The only
// external systems are the ABHA identifier system, the HL7 observation-category and consent-scope code
// systems, and UCUM for units.
import { DOMAIN_MAX, RUDAS_DOMAINS, screen, type RudasDomain, type SchoolingBand } from "@/engine/rudas/score";

export const LOCAL_SYSTEM = "https://xoworoni.example/CodeSystem/rudas-proxy";
export const SESSION_SYSTEM = "https://xoworoni.example/session";
export const ABHA_SYSTEM = "https://healthid.ndhm.gov.in";
const UCUM = "http://unitsofmeasure.org";
const CATEGORY_SYSTEM = "http://terminology.hl7.org/CodeSystem/observation-category";
const CONSENT_SCOPE_SYSTEM = "http://terminology.hl7.org/CodeSystem/consentscope";

export interface FhirInput {
  patient: { id: string; name: { en: string }; sex: "female" | "male"; birthYear: number; district: string; abha: string; schooling: SchoolingBand };
  stateName: string;
  session: { id: string; date: string; kind: "check" | "practice"; total: number | null; domains: Partial<Record<RudasDomain, { score: number | null } | undefined>> } | null;
  abilities: { domain: string; theta: number; se: number }[];
  acoustic: { f0SdSemitones: number; jitterPct: number; shimmerPct: number; hnrDb: number; pauseCount: number; pauseMeanS: number; pauseTotalS: number; articulationRate: number } | null;
  consent: { id: string; at: string; action: "grant" | "change" | "withdraw"; scopes: Partial<Record<"games" | "voice" | "camera" | "share" | "research", boolean>>; hash: string | null } | null;
  guardianName?: string;
  clinicName: string;
  disclaimer: string;
  /** When the bundle is made, "YYYY-MM-DDTHH:MM:SS". */
  generatedAt: string;
}

type Resource = Record<string, unknown> & { resourceType: string; id: string };
export interface FhirBundle {
  resourceType: "Bundle";
  id: string;
  type: "collection";
  timestamp: string;
  meta: { tag: { system: string; code: string; display: string }[] };
  entry: { fullUrl: string; resource: Resource }[];
}

/** A stable UUID-shaped id from a string (FNV-1a), so the same record always gives the same bundle. */
export function uuidFrom(text: string): string {
  let hex = "";
  for (let round = 0; round < 4; round++) {
    let h = 0x811c9dc5 ^ round;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    hex += h.toString(16).padStart(8, "0");
  }
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const DOMAIN_TEXT: Record<RudasDomain, string> = {
  memory: "memory",
  body: "body orientation",
  praxis: "praxis",
  drawing: "visuoconstruction (drawing)",
  judgment: "judgment",
  language: "language (animal naming)",
};

const SCHOOLING_TEXT: Record<SchoolingBand, string> = { "0-6": "0 to 6 years of schooling", "7+": "7 or more years of schooling" };

/** The flag sentence for the report's conclusion. */
export function flagSentence(total: number | null, schooling: SchoolingBand): string {
  if (total === null) return "No weekly check in this record: daily practice only, so there is no score out of 30.";
  const s = screen(total, schooling);
  return s.flagged
    ? `Weekly check ${total}/30 is at or below the cut-off of ${s.cutoff} for ${SCHOOLING_TEXT[schooling]}: clinic review suggested.`
    : `Weekly check ${total}/30 is above the cut-off of ${s.cutoff} for ${SCHOOLING_TEXT[schooling]}.`;
}

export function buildFhirBundle(input: FhirInput): FhirBundle {
  const entries: { fullUrl: string; resource: Resource }[] = [];
  const add = (key: string, resource: Omit<Resource, "id">): string => {
    const id = uuidFrom(`${input.patient.id}|${input.session?.id ?? "none"}|${key}`);
    const fullUrl = `urn:uuid:${id}`;
    entries.push({ fullUrl, resource: { ...resource, id } as Resource });
    return fullUrl;
  };
  const when = input.session?.date ?? input.generatedAt.slice(0, 10);
  const local = (code: string, text: string) => ({ coding: [{ system: LOCAL_SYSTEM, code, display: text }], text });
  const category = [{ coding: [{ system: CATEGORY_SYSTEM, code: "survey", display: "Survey" }] }];

  const patientRef = add("patient", {
    resourceType: "Patient",
    identifier: [{ system: ABHA_SYSTEM, value: input.patient.abha || "not recorded" }],
    name: [{ text: input.patient.name.en }],
    gender: input.patient.sex,
    birthDate: String(input.patient.birthYear),
    address: [{ district: input.patient.district, state: input.stateName, country: "IN" }],
  });
  const observation = (key: string, code: { coding: unknown[]; text: string }, value: Record<string, unknown>, extra: Record<string, unknown> = {}) =>
    add(key, { resourceType: "Observation", status: "final", category, code, subject: { reference: patientRef }, effectiveDateTime: when, ...value, ...extra });

  const results: string[] = [];
  const session = input.session;
  if (session) {
    for (const d of RUDAS_DOMAINS) {
      const score = session.domains[d]?.score;
      if (typeof score !== "number") continue;
      results.push(
        observation(`score-${d}`, local(`score-${d}`, `RUDAS-style digital proxy: ${DOMAIN_TEXT[d]}`), { valueInteger: score }, {
          referenceRange: [{ low: { value: 0 }, high: { value: DOMAIN_MAX[d] }, text: `0 to ${DOMAIN_MAX[d]} points` }],
        }),
      );
    }
    if (session.total !== null) {
      const s = screen(session.total, input.patient.schooling);
      results.push(
        observation("score-total", local("score-total", "RUDAS-style digital proxy: total score"), { valueInteger: session.total }, {
          referenceRange: [{ low: { value: 0 }, high: { value: 30 }, text: `0 to 30 points; cut-off ${s.cutoff} or below for ${SCHOOLING_TEXT[input.patient.schooling]}` }],
          interpretation: [{ text: s.flagged ? "At or below the cut-off" : "Above the cut-off" }],
        }),
      );
    }
  }
  const dimensionless = (value: number) => ({ value: Math.round(value * 1000) / 1000, unit: "1", system: UCUM, code: "1" });
  for (const a of input.abilities) {
    results.push(
      observation(`theta-${a.domain}`, local(`theta-${a.domain}`, `Ability estimate (six-domain IRT, uncalibrated): ${a.domain}`), {}, {
        component: [
          { code: local("theta", "Ability (theta)"), valueQuantity: dimensionless(a.theta) },
          { code: local("theta-se", "Standard error of theta"), valueQuantity: dimensionless(a.se) },
        ],
        note: [{ text: "Item parameters are hand-set placeholders, not calibrated." }],
      }),
    );
  }
  if (input.acoustic) {
    const v = input.acoustic;
    const q = (value: number, unit: string, ucum?: string) => ({ valueQuantity: { value, unit, ...(ucum ? { system: UCUM, code: ucum } : {}) } });
    const voice: [string, string, Record<string, unknown>][] = [
      ["f0-sd", "Voice pitch variability (SD of F0)", q(v.f0SdSemitones, "semitones")],
      ["jitter", "Voice jitter (local)", q(v.jitterPct, "%", "%")],
      ["shimmer", "Voice shimmer (local)", q(v.shimmerPct, "%", "%")],
      ["hnr", "Harmonics-to-noise ratio (approximate)", q(v.hnrDb, "dB", "dB")],
      ["pause-count", "Pauses longer than 250 ms", { valueInteger: v.pauseCount }],
      ["pause-mean", "Mean pause length", q(v.pauseMeanS, "s", "s")],
      ["pause-total", "Total pause time", q(v.pauseTotalS, "s", "s")],
      ["articulation-rate", "Articulation rate (speech bursts per second of speaking)", q(v.articulationRate, "/s", "/s")],
    ];
    for (const [code, text, value] of voice) results.push(observation(`voice-${code}`, local(`voice-${code}`, text), value));
  }

  const conclusion = `${flagSentence(session?.total ?? null, input.patient.schooling)} ${input.disclaimer}`;
  add("report", {
    resourceType: "DiagnosticReport",
    status: "final",
    ...(session ? { identifier: [{ system: SESSION_SYSTEM, value: session.id }] } : {}),
    category,
    code: local("screening-summary", `Cognitive screening summary (RUDAS-style digital proxy, ${session?.kind === "check" ? "weekly check" : "daily practice"})`),
    subject: { reference: patientRef },
    effectiveDateTime: when,
    issued: `${input.generatedAt}+05:30`,
    performer: [{ display: input.clinicName }],
    result: results.map((reference) => ({ reference })),
    conclusion,
  });

  if (input.consent) {
    const c = input.consent;
    const scopeText: Record<string, string> = { games: "Daily games", voice: "Voice measurements (numbers only)", camera: "Camera for body movements (not stored)", share: "Share a summary with the health centre", research: "Use without name for research" };
    add("consent", {
      resourceType: "Consent",
      status: c.action === "withdraw" ? "inactive" : "active",
      scope: { coding: [{ system: CONSENT_SCOPE_SYSTEM, code: "patient-privacy", display: "Privacy Consent" }] },
      category: [{ text: "Consent for cognitive screening and data sharing" }],
      patient: { reference: patientRef },
      dateTime: `${c.at}+05:30`,
      performer: [{ display: input.guardianName ?? "Guardian" }],
      policyRule: { text: "Recorded on the tablet's hash-chained consent ledger" },
      ...(c.hash ? { identifier: [{ system: "https://xoworoni.example/consent-ledger", value: c.hash }] } : {}),
      provision: {
        type: c.action === "withdraw" ? "deny" : "permit",
        provision: Object.entries(c.scopes).map(([k, on]) => ({ type: on ? "permit" : "deny", purpose: [{ system: LOCAL_SYSTEM, code: `consent-${k}`, display: scopeText[k] ?? k }] })),
      },
    });
  }

  return {
    resourceType: "Bundle",
    id: uuidFrom(`bundle|${input.patient.id}|${session?.id ?? "none"}|${input.generatedAt}`),
    type: "collection",
    timestamp: `${input.generatedAt}+05:30`,
    meta: { tag: [{ system: LOCAL_SYSTEM, code: "prototype", display: "Prototype export: screening aid, not a diagnosis" }] },
    entry: entries,
  };
}

/** The session id a bundle describes (from its DiagnosticReport), or null. */
export function sessionIdOf(bundle: FhirBundle): string | null {
  const report = bundle.entry.find((e) => e.resource.resourceType === "DiagnosticReport")?.resource as { identifier?: { system: string; value: string }[] } | undefined;
  return report?.identifier?.find((i) => i.system === SESSION_SYSTEM)?.value ?? null;
}
