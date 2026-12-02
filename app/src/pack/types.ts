// 01_BUILD_SPEC section 4.2. Everything state-specific is described by these types.

export type Lang = "as" | "en";
export type Focus = "center" | "top" | "bottom" | "left" | "right";

export interface PackAsset {
  id: string;
  file: string;
  category: string;
  label_as: string;
  label_roman: string;
  label_en: string;
  must_show: string;
  uses: string[];
  source_page: string;
  license: string;
  license_url?: string;
  author: string;
  focus: Focus;
  original_width?: number;
  original_height?: number;
  /** Present when the subject is small or the file is low resolution: tile or thumb size only. */
  quality_note?: string;
}

/** A thing with no photograph in the manifest (02 pack doc, section 4.3). Shown with IconTile. */
export interface IconItem {
  id: string;
  label_as: string;
  label_en: string;
  /** Name of a lucide icon, resolved through design/iconMap. */
  icon: string;
}

// The shapes below are filled in by the tasks that first use them (A6, A7, A12, A14).
export interface MemorySet {
  id: string;
  theme: string;
  targets: string[];
  distractors: string[];
  /** Easy band: distractors come from this other set, of a different category. */
  easyDistractorsFrom: string;
  /** The scored weekly-check set. Exactly one set has this. */
  scored?: boolean;
}

export type GameId = "memory" | "body" | "praxis" | "drawing" | "judgment" | "language";

export type PictureRef = { kind: "asset"; id: string } | { kind: "icon"; icon: string };

export type Story = "steady" | "decline" | "voice" | "notPlaying" | "belowCutoff";
export type SchoolingBand = "0-6" | "7+";

/** A fictional demo patient (01_BUILD_SPEC section 10.2). */
export interface DemoPatient {
  id: string;
  name: Record<Lang, string>;
  firstName: Record<Lang, string>;
  age: number;
  sex: "female" | "male";
  village: string;
  district: string;
  schooling: SchoolingBand;
  story: Story;
}

export interface DemoPeople {
  patients: DemoPatient[];
  /** The patient the patient area opens for by default. */
  defaultPatientId: string;
  guardians: { id: string; patientId: string; name: string; relationship: string; phone: string }[];
  asha: { id: string; name: Record<Lang, string>; firstName: Record<Lang, string> };
  clinic: { id: string; name: string };
}
export interface ScenarioOption {
  label: Record<Lang, string>;
  kind: "key" | "extra" | "unsafe";
  icon: string;
}
export interface Scenario {
  id: string;
  photo: string;
  /** The scored weekly-check scenario (J1). */
  scored?: boolean;
  question: Record<Lang, string>;
  options: ScenarioOption[];
}
export interface Album {
  key: string;
  cover: string;
  pictures: string[];
}
export interface Lesson {
  id: string;
  title: Record<Lang, string>;
  picture: { kind: "asset"; id: string } | { kind: "icon"; icon: string };
  steps: Record<Lang, string>[];
  tryToday: Record<Lang, string>;
}

export interface Pack {
  id: string;
  name: Record<Lang, string>;
  theme: { primary: string; surface: string; accent: string; positive: string; info: string; ink: string };
  assets: Record<string, PackAsset>;
  /** Asset ids in manifest order. */
  assetOrder: string[];
  iconItems: IconItem[];
  strings: Record<string, Record<Lang, string>>;
  memorySets: MemorySet[];
  /** Picture on each game's intro panel. */
  gamePictures: Record<GameId, PictureRef>;
  /** The reward flower shown after each game (the state flower). */
  rewardPicture: string;
  /** Home-screen picture by part of day (01_BUILD_SPEC section 7.2). */
  homePictures: Record<"morning" | "midday" | "evening", string>;
  /** Cue photos for the animal-names game (section 8, game 6). */
  languageCues: string[];
  /** Calm photo on the rest screen (rule M4). */
  restPicture: string;
  /** Picture on the session-finished screen (section 7.4). */
  donePicture: string;
  demo: DemoPeople;
  /** Keys that have a recorded clip in public/packs/<pack>/audio/<key>.mp3 (task C4). */
  audioClips: string[];
  /** Districts for the onboarding dropdown. */
  districts: string[];
  /** ASHA "what to do" steps per alert rule (section 9 of the pack doc). */
  ashaSteps: Record<"decline" | "voice" | "belowCutoff", Record<Lang, string>[]>;
  judgmentScenarios: Scenario[];
  albums: Album[];
  lessons: Lesson[];
}
