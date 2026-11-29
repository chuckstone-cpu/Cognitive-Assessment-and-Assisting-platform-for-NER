import manifest from "@content/packs/assam/assets-manifest.json";
import type { Pack, PackAsset } from "@/pack/types";
import { iconItems } from "./iconItems";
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
  strings: { ...stringsExtra, ...strings },
  memorySets: [], // task A6
  judgmentScenarios: [], // task A7
  albums: [], // task A12
  lessons: [], // task A14
};
