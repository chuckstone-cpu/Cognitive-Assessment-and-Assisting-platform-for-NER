import { createContext, useContext } from "react";

/**
 * The guardian's "Make it easier" settings as the patient area sees them
 * (04_ELDERLY_UI_GUIDELINES section 12, S1 to S7). Provided once at the app root for the current patient.
 */
export interface PatientPrefs {
  largerText: boolean;
  largerPictures: boolean;
  highContrast: boolean;
  slowerSpeech: boolean;
  louderVibrate: boolean;
  leftHanded: boolean;
  noCameraMic: boolean;
}

export const NO_PREFS: PatientPrefs = {
  largerText: false,
  largerPictures: false,
  highContrast: false,
  slowerSpeech: false,
  louderVibrate: false,
  leftHanded: false,
  noCameraMic: false,
};

export const PatientPrefsContext = createContext<PatientPrefs>(NO_PREFS);

export function usePatientPrefs(): PatientPrefs {
  return useContext(PatientPrefsContext);
}
