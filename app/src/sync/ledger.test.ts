import { describe, expect, it } from "vitest";
import { canonicalJson } from "./hash";
import { sealEntry, verifyLedger, type LedgerEntry } from "./ledger";

type Entry = LedgerEntry & { action: string; scopes: Record<string, boolean> };

async function chain(n: number): Promise<Entry[]> {
  const out: Entry[] = [];
  for (let i = 0; i < n; i++) {
    const e = { id: `c-${i}`, at: `2026-12-0${i + 1}T10:00:00`, action: i ? "change" : "grant", scopes: { games: true, voice: i % 2 === 0 }, prevHash: null, hash: null };
    out.push(await sealEntry(e, out.at(-1)));
  }
  return out;
}

describe("consent ledger hash chain", () => {
  it("canonical JSON sorts keys at every level", () => {
    expect(canonicalJson({ b: 1, a: { d: [2, { y: 1, x: 2 }], c: null } })).toBe('{"a":{"c":null,"d":[2,{"x":2,"y":1}]},"b":1}');
  });

  it("each entry carries the previous entry's hash", async () => {
    const c = await chain(3);
    expect(c[0].prevHash).toBeNull();
    expect(c[1].prevHash).toBe(c[0].hash);
    expect(c[2].prevHash).toBe(c[1].hash);
    expect(c.every((e) => /^[0-9a-f]{64}$/.test(e.hash!))).toBe(true);
  });

  it("an untouched ledger verifies as intact", async () => {
    expect(await verifyLedger(await chain(4))).toEqual({ intact: true, entries: 4 });
  });

  it("editing one field of row 2 shows broken at row 2", async () => {
    const c = await chain(4);
    (c[1].scopes as Record<string, boolean>).voice = true;
    expect(await verifyLedger(c)).toMatchObject({ intact: false, row: 2, reason: "hash" });
  });

  it("re-sealing an edited row still breaks the next row", async () => {
    const c = await chain(4);
    c[1] = await sealEntry({ ...c[1], action: "grant" }, c[0]);
    expect(await verifyLedger(c)).toMatchObject({ intact: false, row: 3, reason: "prevHash" });
  });

  it("removing a row is caught", async () => {
    const c = await chain(4);
    c.splice(1, 1);
    expect(await verifyLedger(c)).toMatchObject({ intact: false, row: 2 });
  });
});
