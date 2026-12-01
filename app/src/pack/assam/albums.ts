import type { Album } from "@/pack/types";

// docs/02_ASSAM_PACK.md section 7, generated from the doc's table so the order is copied exactly.
// "My family" (album.family) is not listed here: it holds only the guardian's own photos and appears only
// when there are some.
export const albums: Album[] = [
  {
    "key": "album.home",
    "cover": "village_house",
    "pictures": [
      "village_house",
      "mud_house",
      "chang_ghar",
      "dheki",
      "taat_xaal",
      "weaving",
      "jakoi_fishing",
      "hearth",
      "pond",
      "paddy_green",
      "goat",
      "bicycle_load"
    ]
  },
  {
    "key": "album.bihu",
    "cover": "bihu_dance",
    "pictures": [
      "bihu_dance",
      "bihu_children",
      "meji",
      "dhol_pepa",
      "japi",
      "gamosa",
      "pitha",
      "til_pitha"
    ]
  },
  {
    "key": "album.food",
    "cover": "jolpan",
    "pictures": [
      "tea_cup",
      "jolpan",
      "thali",
      "laru",
      "tamul_paan",
      "fish",
      "kaji_nemu",
      "rice_plate"
    ]
  },
  {
    "key": "album.places",
    "cover": "brahmaputra",
    "pictures": [
      "tea_garden",
      "tea_plucking",
      "brahmaputra",
      "boat_sunset",
      "ferry",
      "paddy_gold",
      "market",
      "namghar",
      "kamakhya",
      "majuli_satra",
      "majuli_mask",
      "rang_ghar",
      "sivadol"
    ]
  }
];
