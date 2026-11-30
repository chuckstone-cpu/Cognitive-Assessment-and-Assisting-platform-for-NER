import type { DemoPeople } from "@/pack/types";

// 01_BUILD_SPEC section 10.2. Fictional people; any match to a real person is coincidence.
// Assamese names are copied from the spec; first names are the first word of those names.
// Villages and districts have no Assamese form in the docs, so they are kept in English (proper nouns).
// Phone numbers are obviously fake.
export const demoPeople: DemoPeople = {
  defaultPatientId: "joymoti",
  patients: [
    {
      id: "joymoti",
      name: { as: "জয়মতী বৰা", en: "Joymoti Bora" },
      firstName: { as: "জয়মতী", en: "Joymoti" },
      age: 72,
      sex: "female",
      village: "Kamalabari",
      district: "Majuli",
      schooling: "0-6",
      story: "steady",
    },
    {
      id: "dhiren",
      name: { as: "ধীৰেন কলিতা", en: "Dhiren Kalita" },
      firstName: { as: "ধীৰেন", en: "Dhiren" },
      age: 78,
      sex: "male",
      village: "Sarthebari",
      district: "Bajali",
      schooling: "7+",
      story: "decline",
    },
    {
      id: "rupali",
      name: { as: "ৰূপালী পেগু", en: "Rupali Pegu" },
      firstName: { as: "ৰূপালী", en: "Rupali" },
      age: 69,
      sex: "female",
      village: "Jonai",
      district: "Dhemaji",
      schooling: "0-6",
      story: "voice",
    },
    {
      id: "abdul",
      name: { as: "আব্দুল ৰহমান", en: "Abdul Rahman" },
      firstName: { as: "আব্দুল", en: "Abdul" },
      age: 74,
      sex: "male",
      village: "Kalgachia",
      district: "Barpeta",
      schooling: "0-6",
      story: "notPlaying",
    },
    {
      id: "bina",
      name: { as: "বীণা তাঁতী", en: "Bina Tanti" },
      firstName: { as: "বীণা", en: "Bina" },
      age: 70,
      sex: "female",
      village: "Chabua tea estate",
      district: "Dibrugarh",
      schooling: "0-6",
      story: "belowCutoff",
    },
  ],
  // The spec names one guardian (Joymoti's). The others have none until a family member onboards.
  guardians: [{ id: "pallabi", patientId: "joymoti", name: "Pallabi Bora", relationship: "daughter-in-law", phone: "90000 00001" }],
  asha: { id: "minoti", name: { as: "TODO-AS", en: "Minoti Das" }, firstName: { as: "মিনতি", en: "Minoti" } },
  clinic: { id: "kamalabari", name: "Kamalabari health centre (demo)" },
};
