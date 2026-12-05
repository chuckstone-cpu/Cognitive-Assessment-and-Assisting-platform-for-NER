import type { Lang } from "@/pack/types";

// Strings for Phase C (consent seal, FHIR record, encrypted sync). English first; the Assamese stays "TODO-AS"
// until a native speaker translates it.
const T = (en: string): Record<Lang, string> => ({ as: "TODO-AS", en });

export const stringsPhaseC: Record<string, Record<Lang, string>> = {
  "consent.intact": T("The record is intact: {n} entries checked."),
  "consent.broken": T("The record has been changed: broken at row {n}."),
  "consent.sealNote": T("Each entry is sealed with the one before it (SHA-256), so any change shows."),
  "c.fhirNote": T("FHIR R4 Bundle (collection) built from this record. Codes are local: no LOINC or SNOMED codes are claimed."),
  "sync.cryptoNote": T("Sealed with AES-256-GCM. The demo uses one clinic key kept on this device; a real deployment would use the clinic's public key, so the ASHA phone could never read the payload."),
  "sync.export": T("Save bundle as a file"),
  "sync.import": T("Load a bundle file"),
  "sync.imported": T("Bundle loaded: the seal and the encryption check out."),
  "sync.importFailed": T("This bundle file has been changed or damaged, so it was not loaded."),
  "sync.clinicView": T("Received at the health centre: {n} new sessions."),
};
