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
}
export interface ScenarioOption {
  label: Record<Lang, string>;
  kind: "key" | "extra" | "unsafe";
  icon: string;
}
export interface Scenario {
  id: string;
  photo: string;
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
  judgmentScenarios: Scenario[];
  albums: Album[];
  lessons: Lesson[];
}
