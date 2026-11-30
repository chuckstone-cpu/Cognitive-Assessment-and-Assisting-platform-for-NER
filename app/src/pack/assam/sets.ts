import type { MemorySet } from "@/pack/types";

// docs/02_ASSAM_PACK.md section 5, copied exactly. S1 is the scored weekly-check set; S2 to S6 are practice sets.
// easyDistractorsFrom is not in the doc: the doc gives one example (S1 targets with S6 distractors) and
// the rule "distractors from a different category set". The other pairs were chosen to follow that rule.
export const memorySets: MemorySet[] = [
  {
    id: "S1",
    theme: "Market",
    targets: ["tea_cup", "eggs", "soap", "jaggery"],
    distractors: ["rice", "banana", "fish", "orange"],
    easyDistractorsFrom: "S6",
    scored: true,
  },
  {
    id: "S2",
    theme: "Bihu at home",
    targets: ["tamul_paan", "pitha", "gamosa", "japi"],
    distractors: ["xorai", "laru", "dhol_pepa", "kopou"],
    easyDistractorsFrom: "S4",
  },
  {
    id: "S3",
    theme: "Kitchen garden",
    targets: ["banana", "kaji_nemu", "bhut_jolokia", "pumpkin"],
    distractors: ["gourd", "jackfruit", "orange", "betel_leaf"],
    easyDistractorsFrom: "S5",
  },
  {
    id: "S4",
    theme: "Animals at home",
    targets: ["duck", "goat", "cow", "hen"],
    distractors: ["dog", "cat", "crow", "myna"],
    easyDistractorsFrom: "S5",
  },
  {
    id: "S5",
    theme: "Household tools",
    targets: ["dheki", "kula", "khaloi", "lantern"],
    distractors: ["duli", "jakoi_khaloi", "taat_xaal", "saki"],
    easyDistractorsFrom: "S3",
  },
  {
    id: "S6",
    theme: "Forest animals",
    targets: ["rhino", "elephant", "tiger", "buffalo"],
    distractors: ["gibbon", "golden_langur", "hornbill", "monkey"],
    easyDistractorsFrom: "S1",
  },
];
