import recordedClips from "virtual:audio-clips";
import manifest from "@content/packs/assam/assets-manifest.json";
import type { Pack, PackAsset } from "@/pack/types";
import { albums } from "./albums";
import { ashaSteps } from "./ashaSteps";
import { districts } from "./districts";
import { lessons } from "./lessons";
import { stringsClinic } from "./stringsClinic";
import { stringsPhaseC } from "./stringsPhaseC";
import { stringsRoles } from "./stringsRoles";
import { iconItems } from "./iconItems";
import { demoPeople } from "./people";
import { judgmentScenarios } from "./scenarios";
import { memorySets } from "./sets";
import { strings } from "./strings";
import { stringsExtra } from "./stringsExtra";

const assetList = manifest.assets as PackAsset[];

export const assamPack: Pack = {
  id: "assam",
  name: { as: "অসম", en: "Assam" },
  // 01_BUILD_SPEC section 6.1
  theme: {
    primary: "#B3191F",
    surface: "#FBF7EF",
    accent: "#C8962E",
    positive: "#2F6B3A",
    info: "#1F5E7A",
    ink: "#1E1A17",
  },
  assets: Object.fromEntries(assetList.map((a) => [a.id, a])),
  assetOrder: assetList.map((a) => a.id),
  iconItems,
  strings: { ...stringsExtra, ...stringsRoles, ...stringsClinic, ...stringsPhaseC, ...strings },
  memorySets,
  // Intro pictures. The docs name only the drum (dhol_pepa) and loom (taat_xaal) pictures; the others were
  // chosen from the manifest. highway is not used here because it carries a quality note (rule P2).
  gamePictures: {
    memory: { kind: "asset", id: "market" },
    body: { kind: "icon", icon: "PersonStanding" },
    praxis: { kind: "asset", id: "dhol_pepa" },
    drawing: { kind: "asset", id: "taat_xaal" },
    judgment: { kind: "asset", id: "bamboo_bridge" },
    language: { kind: "asset", id: "rhino" },
  },
  rewardPicture: "kopou",
  homePictures: { morning: "tea_cup", midday: "paddy_gold", evening: "brahmaputra" },
  // 01_BUILD_SPEC section 8, game 6. Note: cow carries a quality note (subject small); see PROGRESS.md.
  languageCues: ["rhino", "cow", "duck"],
  restPicture: "boat_sunset",
  donePicture: "bihu_dance",
  demo: demoPeople,
  // Recorded Assamese prompts are added in task C4; until then the browser voice (or silence) is used.
  // Recorded prompts dropped into public/packs/assam/audio/<key>.mp3 (task C4).
  audioClips: recordedClips.assam ?? [],
  judgmentScenarios,
  albums,
  lessons,
  districts,
  ashaSteps,
};
