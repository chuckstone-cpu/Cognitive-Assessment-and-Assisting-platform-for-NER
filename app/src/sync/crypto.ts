// Bundle encryption (01_BUILD_SPEC section 10.5): the FHIR JSON is gzipped, then sealed with AES-256-GCM.
// A SHA-256 of the ciphertext travels with it, so a changed byte is caught before decryption; GCM's own tag
// catches it again during decryption. The demo uses one symmetric clinic key kept on this device; a real
// deployment would encrypt to the clinic's public key so the ASHA phone could never read the payload.
import { sha256Hex } from "./hash";

export class BundleError extends Error {
  constructor(
    readonly reason: "format" | "seal" | "decrypt" | "content",
    message: string,
  ) {
    super(message);
    this.name = "BundleError";
  }
}

export function toBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function fromBase64(text: string): Uint8Array {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

/** Typed-array views as the Web APIs' BufferSource (TypeScript 5.7 types typed arrays by their buffer). */
export const bytesOf = (u: Uint8Array) => u as Uint8Array<ArrayBuffer>;

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const out = new Response(new Blob([bytesOf(data)]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}
export const gzip = (data: Uint8Array) => pipe(data, new CompressionStream("gzip"));
export const gunzip = (data: Uint8Array) => pipe(data, new DecompressionStream("gzip"));

export async function newClinicKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, true, ["encrypt", "decrypt"]);
}
export async function exportKey(key: CryptoKey): Promise<string> {
  return toBase64(new Uint8Array(await crypto.subtle.exportKey("raw", key)));
}
export async function importKey(raw: string): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", bytesOf(fromBase64(raw)), { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export interface SealedPayload {
  payloadCipher: string;
  iv: string;
  sha256: string;
  sizeBytes: number;
}

export async function sealPayload(key: CryptoKey, json: string): Promise<SealedPayload> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const zipped = await gzip(new TextEncoder().encode(json));
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytesOf(zipped)));
  return { payloadCipher: toBase64(cipher), iv: toBase64(iv), sha256: await sha256Hex(cipher), sizeBytes: cipher.length };
}

/** Checks the seal, decrypts and unzips. Throws a BundleError with a plain reason if anything is wrong. */
export async function openPayload(key: CryptoKey, sealed: Pick<SealedPayload, "payloadCipher" | "iv" | "sha256">): Promise<string> {
  let cipher: Uint8Array;
  let iv: Uint8Array;
  try {
    cipher = fromBase64(sealed.payloadCipher);
    iv = fromBase64(sealed.iv);
  } catch {
    throw new BundleError("format", "The bundle's payload is not valid base64.");
  }
  if ((await sha256Hex(cipher)) !== sealed.sha256) throw new BundleError("seal", "The SHA-256 seal does not match: the bundle was changed after it was made.");
  let zipped: Uint8Array;
  try {
    zipped = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytesOf(iv) }, key, bytesOf(cipher)));
  } catch {
    throw new BundleError("decrypt", "The payload could not be decrypted with the clinic key: it was changed, or it is for another clinic.");
  }
  return new TextDecoder().decode(await gunzip(zipped));
}
