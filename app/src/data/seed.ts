import type { DemoPatient, Pack, Story } from "@/pack/types";
import { cutoffFor, sessionTotal } from "@/engine/rudas";
import { addDays } from "./clock";
import { makeRng, type Rng } from "./rng";
import {
  DOMAIN_MAX,
  DOMAINS,
  type AbilityRow,
  type AcousticRow,
  type AlertRow,
  type BundleRow,
  type Domain,
  type DomainResult,
  type GuardianRow,
  type PatientRow,
  type SessionRow,
} from "./types";

// Demo seed (01_BUILD_SPEC section 10.2): five patients, 90 days of history that tells each patient's story.
// Deterministic: the same pack and the same "today" always give exactly the same rows.
// All numbers are invented for the demo. Nothing here is real patient data.

export const SEED_VERSION = "v1";
const HISTORY_DAYS = 89; // days before today with possible sessions; today itself is left free to play

export interface SeedData {
  patients: PatientRow[];
  guardians: GuardianRow[];
  sessions: SessionRow[];
  abilities: AbilityRow[];
  acoustics: AcousticRow[];
  alerts: AlertRow[];
  bundles: BundleRow[];
}

const BASE_RT_MS: Record<Domain, number> = { memory: 2600, body: 3200, praxis: 5800, drawing: 4200, judgment: 3500, language: 3000 };

/** How far through the 60-day decline a day is: 0 before it starts, 1 on the last day. */
function declineFraction(daysAgo: number): number {
  return daysAgo > 60 ? 0 : (60 - daysAgo) / 60;
}

function thetaTrend(story: Story, daysAgo: number): number {
  switch (story) {
    case "decline":
      return 0.35 - 1.25 * declineFraction(daysAgo);
    case "voice":
      return 0.05;
    case "notPlaying":
      return 0.5;
    case "belowCutoff":
      return -0.75;
    default:
      return 0.25;
  }
}

function scoreTarget(story: Story, daysAgo: number): number {
  switch (story) {
    case "decline":
      return 27 - 4 * declineFraction(daysAgo);
    case "voice":
      return 26;
    case "belowCutoff":
      return daysAgo <= 21 ? 23.5 : 25.5;
    default:
      return 27;
  }
}

/** Spread a total out of 30 over the six domains. Memory is scored in steps of 2 (2 points per item). */
function distribute(total: number, rng: Rng): Record<Domain, number> {
  const scores = { ...DOMAIN_MAX };
  let deficit = 30 - total;
  while (deficit > 0) {
    const options = DOMAINS.filter((d) => (d === "memory" ? scores[d] >= 2 && deficit >= 2 : scores[d] >= 1));
    const weights = options.map((d) => scores[d]);
    let r = rng.next() * weights.reduce((a, b) => a + b, 0);
    let chosen = options[options.length - 1];
    for (let i = 0; i < options.length; i++) {
      r -= weights[i];
      if (r < 0) {
        chosen = options[i];
        break;
      }
    }
    const step = chosen === "memory" ? 2 : 1;
    scores[chosen] -= step;
    deficit -= step;
  }
  return scores;
}

const round = (n: number, places = 2) => Math.round(n * 10 ** places) / 10 ** places;

function mockAbha(rng: Rng): string {
  const d = Array.from({ length: 14 }, (_, i) => (i === 0 ? rng.int(1, 9) : rng.int(0, 9))).join("");
  return `${d.slice(0, 2)}-${d.slice(2, 6)}-${d.slice(6, 10)}-${d.slice(10, 14)}`;
}

function seedPatient(p: DemoPatient, today: string, out: SeedData, clinicId: string) {
  const rng = makeRng(`xoworoni-seed-${SEED_VERSION}:${p.id}`);

  out.patients.push({
    id: p.id,
    name: p.name,
    firstName: p.firstName,
    age: p.age,
    birthYear: Number(today.slice(0, 4)) - p.age,
    sex: p.sex,
    village: p.village,
    district: p.district,
    schooling: p.schooling,
    abha: mockAbha(rng),
    story: p.story,
    taught: false,
  });

  // Fixed per-person traits.
  const domainOffset = Object.fromEntries(DOMAINS.map((d) => [d, rng.normal() * 0.25])) as Record<Domain, number>;
  const voice = {
    f0: 2.4 + rng.normal() * 0.2,
    jitter: 0.75 + rng.normal() * 0.05,
    shimmer: 3.4 + rng.normal() * 0.2,
    hnr: 16 + rng.normal() * 0.6,
  };

  let count = 0;
  for (let daysAgo = HISTORY_DAYS; daysAgo >= 1; daysAgo--) {
    const date = addDays(today, -daysAgo);
    const kind: SessionRow["kind"] = daysAgo % 7 === 0 ? "check" : "practice";
    const skipRoll = rng.next();
    // Abdul's story: played well, then nothing since six days ago.
    if (p.story === "notPlaying" && daysAgo <= 5) continue;
    // About one missed day in sixteen, never on a weekly-check day, and never in Rupali's last three days
    // (her story is about her last three sessions).
    const keep = p.story === "voice" && daysAgo <= 3;
    if (kind === "practice" && skipRoll < 0.06 && !keep) continue;
    count++;

    const id = `${p.id}-${date}`;
    const minute = rng.int(0, 50);
    const startedAt = `${date}T09:${String(minute).padStart(2, "0")}:00`;
    const endedAt = `${date}T09:${String(minute + 9).padStart(2, "0")}:30`;

    // Ability, per domain.
    const overall = thetaTrend(p.story, daysAgo) + rng.normal() * 0.12;
    const se = 0.35 + 0.55 * Math.exp(-count / 12);
    for (const d of DOMAINS) {
      out.abilities.push({
        id: `${id}-${d}`,
        sessionId: id,
        patientId: p.id,
        date,
        domain: d,
        theta: round(overall + domainOffset[d] + rng.normal() * 0.15),
        se: round(se + rng.normal() * 0.02),
      });
    }

    // RUDAS-style score out of 30, kept on the right side of the cut-off for each story.
    let total = Math.round(scoreTarget(p.story, daysAgo) + rng.normal());
    total = Math.max(10, Math.min(30, total));
    if (kind === "check") {
      const cut = cutoffFor(p.schooling);
      if (p.story === "belowCutoff" && daysAgo <= 14) total = Math.min(total, cut);
      else total = Math.max(total, cut + 1);
    }
    const scores = distribute(total, rng);
    const slow = p.story === "decline" ? 0.5 * declineFraction(daysAgo) : 0;
    const domains = Object.fromEntries(
      DOMAINS.map((d): [Domain, DomainResult] => {
        const items = kind === "check" ? 1 : 3;
        return [
          d,
          {
            score: scores[d],
            items,
            correct: Math.round((items * scores[d]) / DOMAIN_MAX[d]),
            medianRtMs: Math.round(BASE_RT_MS[d] * (1 + slow) * Math.exp(rng.normal() * 0.1)),
          },
        ];
      }),
    ) as Record<Domain, DomainResult>;

    out.sessions.push({
      id,
      patientId: p.id,
      date,
      startedAt,
      endedAt,
      kind,
      complete: true,
      source: "seed",
      domains,
      // Only the weekly check has a total out of 30 (engine/rudas sessionTotal).
      total: sessionTotal(kind, Object.fromEntries(DOMAINS.map((d) => [d, domains[d].score]))),
      steps: [],
      flowers: 6,
      helperAssisted: false,
    });

    // Voice numbers from the animal-names game. Rupali's story: a sudden rise in the last three sessions.
    const suddenVoice = p.story === "voice" && daysAgo <= 3;
    const pauseMean = 0.55 + 0.35 * declineFraction(p.story === "decline" ? daysAgo : 999) + rng.normal() * 0.05;
    const pauseCount = Math.max(2, Math.round(6 + rng.normal() * 1.5));
    out.acoustics.push({
      id: `${id}-voice`,
      sessionId: id,
      patientId: p.id,
      date,
      f0SdSemitones: round(voice.f0 + rng.normal() * 0.15),
      jitterPct: round(suddenVoice ? 1.9 + rng.normal() * 0.1 : Math.max(0.2, voice.jitter + rng.normal() * 0.08)),
      shimmerPct: round(suddenVoice ? 6.8 + rng.normal() * 0.3 : Math.max(1, voice.shimmer + rng.normal() * 0.3)),
      hnrDb: round(voice.hnr + rng.normal() * 0.8 - (suddenVoice ? 4 : 0), 1),
      pauseCount,
      pauseMeanS: round(pauseMean),
      pauseTotalS: round(pauseMean * pauseCount),
      articulationRate: round(3.1 - (p.story === "decline" ? 0.6 * declineFraction(daysAgo) : 0) + rng.normal() * 0.15),
    });
  }

  // Seeded alerts (task B4 computes them from these numbers instead).
  const alert = (rule: AlertRow["rule"], partial: Omit<AlertRow, "id" | "patientId" | "rule" | "status">) =>
    out.alerts.push({ id: `alert-${p.id}-${rule}`, patientId: p.id, rule, status: "open", ...partial });
  if (p.story === "decline") alert("decline", { audience: ["asha", "clinic"], ashaColour: "amber", urgent: false, raisedAt: `${addDays(today, -2)}T10:00:00` });
  if (p.story === "voice") alert("voice", { audience: ["asha", "clinic"], ashaColour: "amber", urgent: true, raisedAt: `${addDays(today, -1)}T10:00:00` });
  if (p.story === "belowCutoff") alert("belowCutoff", { audience: ["clinic", "asha"], ashaColour: "blue", urgent: false, raisedAt: `${addDays(today, -7)}T10:00:00` });
  if (p.story === "notPlaying") alert("notPlaying", { audience: ["family"], ashaColour: null, urgent: false, raisedAt: `${addDays(today, -1)}T10:00:00` });

  // One bundle waiting on the tablet for three of the patients, for the sync screen (task A15).
  if (["steady", "decline", "voice"].includes(p.story)) {
    const last = out.sessions.filter((s) => s.patientId === p.id).at(-1)!;
    const createdAt = `${last.date}T10:00:00`;
    out.bundles.push({
      id: `bundle-${last.id}`,
      patientId: p.id,
      sessionId: last.id,
      source: `dtn://tablet/${p.id}`,
      destination: `dtn://clinic/${clinicId}`,
      createdAt,
      lifetimeDays: 30,
      sizeBytes: 3000 + Math.round(rng.next() * 6000),
      holder: "tablet",
      hops: [{ holder: "tablet", at: createdAt }],
      sha256: null,
      payloadCipher: null,
      iv: null,
    });
  }
}

/** Builds the whole demo data set for the given day. Pure: no database, no clock. */
export function generateSeed(pack: Pack, today: string): SeedData {
  const out: SeedData = { patients: [], guardians: [], sessions: [], abilities: [], acoustics: [], alerts: [], bundles: [] };
  for (const p of pack.demo.patients) seedPatient(p, today, out, pack.demo.clinic.id);
  out.guardians = pack.demo.guardians.map((g) => ({ ...g }));
  return out;
}

export interface StorySummary {
  patientId: string;
  story: Story;
  sessions: number;
  first14MeanTheta: number;
  last30MeanTheta: number;
  lastJitter: number[];
  daysSinceLastSession: number | null;
  lastTwoCheckScores: number[];
}

type SummaryInput = Pick<SeedData, "patients" | "sessions" | "abilities" | "acoustics">;

/** The five-row check that each patient's story is visible in the numbers (task A4). */
export function summarise(data: SummaryInput, today: string): StorySummary[] {
  const mean = (xs: number[]) => (xs.length ? round(xs.reduce((a, b) => a + b, 0) / xs.length) : NaN);
  return data.patients.map((p) => {
    const sessions = data.sessions.filter((s) => s.patientId === p.id).sort((a, b) => a.date.localeCompare(b.date));
    const thetaBySession = new Map<string, number[]>();
    for (const a of data.abilities.filter((x) => x.patientId === p.id)) {
      thetaBySession.set(a.sessionId, [...(thetaBySession.get(a.sessionId) ?? []), a.theta]);
    }
    const overall = (s: SessionRow) => mean(thetaBySession.get(s.id) ?? []);
    const first = sessions[0]?.date;
    const firstWindowEnd = first ? addDays(first, 14) : "";
    const last30Start = addDays(today, -30);
    const last = sessions.at(-1);
    return {
      patientId: p.id,
      story: p.story,
      sessions: sessions.length,
      first14MeanTheta: mean(sessions.filter((s) => s.date < firstWindowEnd).map(overall)),
      last30MeanTheta: mean(sessions.filter((s) => s.date >= last30Start).map(overall)),
      lastJitter: data.acoustics
        .filter((a) => a.patientId === p.id)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-3)
        .map((a) => a.jitterPct),
      daysSinceLastSession: last ? Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${last.date}T12:00:00Z`)) / 86_400_000) : null,
      lastTwoCheckScores: sessions
        .filter((s) => s.kind === "check" && s.total !== null)
        .slice(-2)
        .reverse()
        .map((s) => s.total as number),
    };
  });
}
