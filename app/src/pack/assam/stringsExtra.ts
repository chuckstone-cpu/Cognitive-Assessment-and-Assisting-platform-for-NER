import type { Lang } from "@/pack/types";

// Strings the screens need that are NOT in docs/02_ASSAM_PACK.md section 3.
// Working rule 7: English is written, the Assamese value stays "TODO-AS" until a native speaker supplies it.
// Every key here is listed under "Open gaps" in PROGRESS.md.
export const stringsExtra: Record<string, Record<Lang, string>> = {
  "ui.step": { as: "TODO-AS", en: "Step {n} of {total}" },
  "ui.close": { as: "TODO-AS", en: "Close" },
  "ui.demo": { as: "TODO-AS", en: "Demo" },
  "ui.demoConsole": { as: "TODO-AS", en: "Demo console" },
  "ui.photoCredits": { as: "TODO-AS", en: "Photo credits" },
  "ui.photoCredits.intro": {
    as: "TODO-AS",
    en: "Every photograph comes from Wikimedia Commons and is used under the licence shown. Pictures are resized only.",
  },
  "ui.photoCredits.picture": { as: "TODO-AS", en: "Picture" },
  "ui.photoCredits.author": { as: "TODO-AS", en: "Author" },
  "ui.photoCredits.licence": { as: "TODO-AS", en: "Licence" },
  "ui.photoCredits.source": { as: "TODO-AS", en: "Source" },
  "ui.photoCredits.noAuthor": { as: "TODO-AS", en: "Not recorded in the manifest" },
  "ui.photoCredits.open": { as: "TODO-AS", en: "Open" },
  "ui.placeholder": { as: "TODO-AS", en: "This screen is a placeholder. It is built in task {task}." },
  "ui.notFound": { as: "TODO-AS", en: "This page does not exist." },
  "ui.backToStart": { as: "TODO-AS", en: "Back to the start" },
  "g.album.title": { as: "TODO-AS", en: "Family album" },
  "a.detail.title": { as: "TODO-AS", en: "Alert detail" },
  "c.record.title": { as: "TODO-AS", en: "Patient record" },
  // Patient area (A5). These show in English until a native speaker supplies the Assamese.
  "p.partOfDay.morning": { as: "TODO-AS", en: "It is morning" },
  "p.partOfDay.midday": { as: "TODO-AS", en: "It is afternoon" },
  "p.partOfDay.evening": { as: "TODO-AS", en: "It is evening" },
  "teach.speaker": { as: "TODO-AS", en: "Touch the speaker to hear again" },
  "teach.picture": { as: "TODO-AS", en: "Touch a picture to choose it" },
  "teach.button": { as: "TODO-AS", en: "Touch the red button to go on" },
  "teach.again": { as: "TODO-AS", en: "Teaching" },
  "p.stopToday": { as: "TODO-AS", en: "Stop for today" },
  "g5.intro": { as: "TODO-AS", en: "Look at the picture and choose what you would do" },
  "common.undo": { as: "TODO-AS", en: "Undo" },
  "album.talk": { as: "TODO-AS", en: "Talk about it" },
};
