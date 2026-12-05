import { useEffect } from "react";
import { RouterProvider } from "react-router-dom";
import { NO_PREFS, PatientPrefsContext } from "@/design";
import { db, ensureSeeded, runTriage, useCurrentPatient, useDemoClock } from "@/data";
import { setSpeechPrefs } from "@/i18n";
import { usePack } from "@/pack";
import { router } from "@/routes";

declare global {
  interface Window {
    /** Development only: lets the test and screenshot scripts read the local database. */
    __xoworoni?: { db: typeof db; lastResult?: unknown; spoken?: Set<string> };
  }
}

export function App() {
  const pack = usePack();
  const { patient } = useCurrentPatient();
  const prefs = patient?.settings ?? NO_PREFS;

  const today = useDemoClock().today;

  useEffect(() => {
    if (import.meta.env.DEV) window.__xoworoni = { db, spoken: new Set() };
  }, []);

  // Seed on the first run, then triage for the demo date (section 9.5): moving the clock can raise "not playing".
  useEffect(() => {
    void ensureSeeded(pack).then(() => runTriage(today));
  }, [pack, today]);

  // Guardian settings S4 and S5 change how the tablet speaks.
  useEffect(() => {
    setSpeechPrefs({ slower: prefs.slowerSpeech, louder: prefs.louderVibrate });
  }, [prefs.slowerSpeech, prefs.louderVibrate]);

  return (
    <PatientPrefsContext.Provider value={prefs}>
      <RouterProvider router={router} />
    </PatientPrefsContext.Provider>
  );
}
