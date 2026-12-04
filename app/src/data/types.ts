import type { GameId, Lang, SchoolingBand, Story } from "@/pack/types";

// Local database rows (01_BUILD_SPEC section 10.1). Dates are local calendar days "YYYY-MM-DD";
// times are local "YYYY-MM-DDTHH:MM:SS" with no zone, because the demo clock can be moved.

export type Domain = GameId;
export const DOMAINS: Domain[] = ["memory", "body", "praxis", "drawing", "judgment", "language"];

/** RUDAS-style maximum per domain (section 7.14). They sum to 30. Set in engine/rudas. */
export { DOMAIN_MAX } from "@/engine/rudas/score";

/** Per-patient "Make it easier" settings (04_ELDERLY_UI_GUIDELINES section 12, S1 to S7). */
export interface PatientSettings {
  largerText: boolean;
  largerPictures: boolean;
  highContrast: boolean;
  slowerSpeech: boolean;
  louderVibrate: boolean;
  leftHanded: boolean;
  noCameraMic: boolean;
}

export const DEFAULT_PATIENT_SETTINGS: PatientSettings = {
  largerText: false,
  largerPictures: false,
  highContrast: false,
  slowerSpeech: false,
  louderVibrate: false,
  leftHanded: false,
  noCameraMic: false,
};

export interface PatientRow {
  id: string;
  name: Record<Lang, string>;
  firstName: Record<Lang, string>;
  age: number;
  birthYear: number;
  sex: "female" | "male";
  village: string;
  district: string;
  schooling: SchoolingBand;
  /** Mock ABHA number, format NN-NNNN-NNNN-NNNN. Generated locally; no NHA call. */
  abha: string;
  story: Story;
  /** The first-run teaching screens (rule N5) have been completed. */
  taught: boolean;
  /** Filled in by the guardian at onboarding (task A13). */
  village_as?: string;
  hearingNote?: boolean;
  sightNote?: boolean;
  preferredLanguage?: string;
  schoolingYears?: "0" | "1-6" | "7+";
  settings?: PatientSettings;
}

export interface GuardianRow {
  id: string;
  patientId: string;
  name: string;
  relationship: string;
  phone: string;
}

export interface DomainResult {
  /** RUDAS-style points, out of DOMAIN_MAX. Null when the game has not been built yet. */
  score: number | null;
  items: number;
  correct: number;
  medianRtMs: number;
}

export interface StepRecord {
  stepId: string;
  gameId: Domain;
  startedAt: string;
  endedAt: string;
  /** The game's own result object: correct (0 to 1), responseTimeMs and raw data. Null for placeholder steps. */
  result: unknown;
  helperAssisted: boolean;
  /** The adaptive bank item given in this step (task B1). */
  itemId?: string;
}

export interface SessionRow {
  id: string;
  patientId: string;
  date: string;
  startedAt: string;
  endedAt: string | null;
  /** Weekly scored check, or daily adaptive practice. */
  kind: "check" | "practice";
  complete: boolean;
  source: "seed" | "live";
  domains: Partial<Record<Domain, DomainResult>>;
  /** Out of 30. Null until every domain has a score. */
  total: number | null;
  steps: StepRecord[];
  /** Flowers earned (one per finished game). */
  flowers: number;
  helperAssisted: boolean;
}

export interface AbilityRow {
  id: string;
  sessionId: string;
  patientId: string;
  date: string;
  domain: Domain;
  theta: number;
  se: number;
  /** True when the domain was not played this session and the previous estimate was carried forward. */
  carried?: boolean;
}

export interface AcousticRow {
  id: string;
  /** Which task the voice came from: the animal-names game (the comparable one) or talking in the album. */
  source?: "game" | "album";
  sessionId: string;
  patientId: string;
  date: string;
  f0SdSemitones: number;
  jitterPct: number;
  shimmerPct: number;
  hnrDb: number;
  pauseCount: number;
  pauseMeanS: number;
  pauseTotalS: number;
  articulationRate: number;
}

export type AlertRule = "decline" | "voice" | "belowCutoff" | "notPlaying";

export interface AlertRow {
  id: string;
  patientId: string;
  rule: AlertRule;
  audience: ("asha" | "clinic" | "family")[];
  /** Bar colour on the ASHA card: amber = visit this week, blue = information. Null when not for the ASHA. */
  ashaColour: "amber" | "blue" | null;
  urgent: boolean;
  raisedAt: string;
  status: "open" | "visited";
  outcome?: "fine" | "referred" | "notMet";
  /** The numbers behind the rule's decision (task B4). */
  detail?: Record<string, number | string | boolean>;
}

export interface ConsentScopes {
  games: boolean;
  voice: boolean;
  camera: boolean;
  share: boolean;
  research: boolean;
}

export interface ConsentRow {
  id: string;
  patientId: string;
  guardianId: string;
  at: string;
  action: "grant" | "change" | "withdraw";
  scopes: ConsentScopes;
  prevHash: string | null;
  hash: string | null;
  /** On the first (grant) entry: how the guardian signed. The drawing itself is not stored. */
  signature?: "drawn" | "typed";
  signedName?: string;
}

export interface BundleRow {
  id: string;
  patientId: string;
  sessionId: string;
  source: string;
  destination: string;
  createdAt: string;
  lifetimeDays: number;
  sizeBytes: number;
  holder: "tablet" | "asha" | "clinic";
  hops: { holder: "tablet" | "asha" | "clinic"; at: string }[];
  /** Filled in task C3 (real AES-256-GCM). Null on seeded Phase A bundles. */
  sha256: string | null;
  payloadCipher: string | null;
  iv: string | null;
  /** When the tablet was shown the health centre's delivery receipt (on the next collect after delivery). */
  receiptAt?: string;
}

export interface FamilyPhotoRow {
  id: string;
  patientId: string;
  name: string;
  relationship: string;
  blob: Blob;
  addedAt: string;
}

export interface LessonReadRow {
  patientId: string;
  lessonId: string;
  at: string;
}

export interface SettingRow {
  key: string;
  value: unknown;
}
