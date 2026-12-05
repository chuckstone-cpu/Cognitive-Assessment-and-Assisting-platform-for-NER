import { describe, expect, it } from "vitest";
import { bundleFile, makeBundle, openBundle, parseBundleFile } from "./bundle";
import { BundleError, fromBase64, newClinicKey, toBase64 } from "./crypto";
import { buildFhirBundle } from "./fhir";
import { sha256Hex } from "./hash";

const fhir = buildFhirBundle({
  patient: { id: "p1", name: { en: "Test Person" }, sex: "male", birthYear: 1950, district: "D", abha: "12-3456-7890-1234", schooling: "7+" },
  stateName: "S",
  session: { id: "s1", date: "2026-12-01", kind: "practice", total: null, domains: {} },
  abilities: [{ domain: "memory", theta: 0.1, se: 0.4 }],
  acoustic: null,
  consent: null,
  clinicName: "C",
  disclaimer: "Screening aid. Not a diagnosis.",
  generatedAt: "2026-12-01T10:00:00",
});

async function sample() {
  const key = await newClinicKey();
  const b = await makeBundle({ key, fhir, patientId: "p1", sessionId: "s1", clinicId: "c", createdAt: "2026-12-01T10:00:00" });
  return { key, b };
}

/** Flips one bit of one byte in the middle of the ciphertext. */
function flipOneByte(cipher: string): string {
  const bytes = fromBase64(cipher);
  bytes[Math.floor(bytes.length / 2)] ^= 0x01;
  return toBase64(bytes);
}

describe("encrypted bundles (section 10.5)", () => {
  it("round-trips: the clinic key opens what the tablet sealed", async () => {
    const { key, b } = await sample();
    expect(b.holder).toBe("tablet");
    expect(b.destination).toBe("dtn://clinic/c");
    expect(b.lifetimeDays).toBe(30);
    expect((await openBundle(key, b)).entry.length).toBe(fhir.entry.length);
  });

  it("the stored payload is ciphertext: not JSON, not even after base64 decoding", async () => {
    const { b } = await sample();
    expect(() => JSON.parse(b.payloadCipher!)).toThrow();
    expect(() => JSON.parse(new TextDecoder().decode(fromBase64(b.payloadCipher!)))).toThrow();
    expect(b.payloadCipher).not.toContain("Test Person");
    expect(atob(b.payloadCipher!)).not.toContain("Patient");
  });

  it("one changed byte fails the SHA-256 seal", async () => {
    const { key, b } = await sample();
    await expect(openBundle(key, { ...b, payloadCipher: flipOneByte(b.payloadCipher!) })).rejects.toMatchObject({ reason: "seal" });
  });

  it("one changed byte with a recomputed seal still fails decryption (GCM tag)", async () => {
    const { key, b } = await sample();
    const changed = flipOneByte(b.payloadCipher!);
    const sha = await sha256Hex(fromBase64(changed));
    await expect(openBundle(key, { ...b, payloadCipher: changed, sha256: sha })).rejects.toMatchObject({ reason: "decrypt" });
  });

  it("another clinic's key cannot open it", async () => {
    const { b } = await sample();
    await expect(openBundle(await newClinicKey(), b)).rejects.toBeInstanceOf(BundleError);
  });

  it("an envelope that names another session is refused", async () => {
    const { key, b } = await sample();
    await expect(openBundle(key, { ...b, sessionId: "other" })).rejects.toMatchObject({ reason: "content" });
  });

  it("a saved file reads back; a damaged one is refused with a clear message", async () => {
    const { b } = await sample();
    expect(parseBundleFile(bundleFile(b)).id).toBe(b.id);
    expect(() => parseBundleFile("not json")).toThrow(/not a bundle file/);
    expect(() => parseBundleFile(JSON.stringify({ format: "xoworoni-bundle", bundle: { id: "x" } }))).toThrow(/missing/);
  });
});
