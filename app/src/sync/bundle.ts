// Delay-tolerant sync bundles (01_BUILD_SPEC section 10.5). A bundle is an envelope (where from, where to, how
// long it may live, who holds it now and who held it before) around an encrypted FHIR payload.
import { BundleError, openPayload, sealPayload } from "./crypto";
import { sessionIdOf, type FhirBundle } from "./fhir";

export type Holder = "tablet" | "asha" | "clinic";

export interface SyncBundle {
  id: string;
  patientId: string;
  sessionId: string;
  source: string;
  destination: string;
  createdAt: string;
  lifetimeDays: number;
  sizeBytes: number;
  holder: Holder;
  hops: { holder: Holder; at: string }[];
  sha256: string | null;
  payloadCipher: string | null;
  iv: string | null;
  receiptAt?: string;
}

export const LIFETIME_DAYS = 30;

export async function makeBundle(opts: { key: CryptoKey; fhir: FhirBundle; patientId: string; sessionId: string; clinicId: string; createdAt: string; id?: string }): Promise<SyncBundle> {
  const sealed = await sealPayload(opts.key, JSON.stringify(opts.fhir));
  return {
    id: opts.id ?? `bundle-${opts.sessionId}`,
    patientId: opts.patientId,
    sessionId: opts.sessionId,
    source: `dtn://tablet/${opts.patientId}`,
    destination: `dtn://clinic/${opts.clinicId}`,
    createdAt: opts.createdAt,
    lifetimeDays: LIFETIME_DAYS,
    holder: "tablet",
    hops: [{ holder: "tablet", at: opts.createdAt }],
    ...sealed,
  };
}

/** The decrypted FHIR bundle inside, after the seal and decryption checks; also checks it names its session. */
export async function openBundle(key: CryptoKey, b: Pick<SyncBundle, "payloadCipher" | "iv" | "sha256" | "sessionId">): Promise<FhirBundle> {
  if (!b.payloadCipher || !b.iv || !b.sha256) throw new BundleError("format", "This bundle has no encrypted payload.");
  const text = await openPayload(key, { payloadCipher: b.payloadCipher, iv: b.iv, sha256: b.sha256 });
  let fhir: FhirBundle;
  try {
    fhir = JSON.parse(text) as FhirBundle;
  } catch {
    throw new BundleError("content", "The decrypted payload is not FHIR JSON.");
  }
  if (fhir.resourceType !== "Bundle" || sessionIdOf(fhir) !== b.sessionId) throw new BundleError("content", "The payload does not match the envelope.");
  return fhir;
}

/** The file written by "Save bundle as a file" (.bundle.json): the envelope with the encrypted payload. */
export function bundleFile(b: SyncBundle): string {
  const { receiptAt: _r, ...rest } = b;
  return JSON.stringify({ format: "xoworoni-bundle", version: 1, bundle: rest }, null, 2);
}

/** Reads a .bundle.json file back; throws a BundleError if it is not one. */
export function parseBundleFile(text: string): SyncBundle {
  let data: { format?: string; bundle?: SyncBundle };
  try {
    data = JSON.parse(text);
  } catch {
    throw new BundleError("format", "This is not a bundle file (it is not JSON).");
  }
  const b = data?.bundle;
  const fields: (keyof SyncBundle)[] = ["id", "patientId", "sessionId", "source", "destination", "createdAt", "payloadCipher", "iv", "sha256"];
  if (data?.format !== "xoworoni-bundle" || !b || fields.some((f) => typeof b[f] !== "string")) throw new BundleError("format", "This is not a bundle file, or parts of it are missing.");
  return b;
}
