// Hash-chained consent ledger (01_BUILD_SPEC section 10.3): hash = SHA-256(prevHash + canonical JSON of the rest).
// Changing any field of any entry, or removing or reordering entries, breaks the chain from that row on.
import { canonicalJson, sha256Hex } from "./hash";

/** Any ledger entry: these four fields plus whatever the entry records. */
export interface LedgerEntry {
  id: string;
  at: string;
  prevHash: string | null;
  hash: string | null;
}

/** The hash an entry should have, given the hash of the entry before it. */
export async function entryHash<T extends LedgerEntry>(entry: T, prevHash: string | null): Promise<string> {
  const { prevHash: _p, hash: _h, ...rest } = entry;
  return sha256Hex(`${prevHash ?? ""}${canonicalJson(rest)}`);
}

/** Seals a new entry onto the end of a chain. */
export async function sealEntry<T extends LedgerEntry>(entry: T, previous: LedgerEntry | null | undefined): Promise<T> {
  const prevHash = previous?.hash ?? null;
  return { ...entry, prevHash, hash: await entryHash(entry, prevHash) };
}

/** Ledger order: by time, then id (ids carry a millisecond stamp and a counter). */
export const ledgerOrder = <T extends LedgerEntry>(a: T, b: T) => a.at.localeCompare(b.at) || a.id.localeCompare(b.id);

export type LedgerCheck = { intact: true; entries: number } | { intact: false; entries: number; row: number; id: string; reason: "prevHash" | "hash" };

/** Walks the chain in order. Row numbers count from 1, as shown in the ledger table. */
export async function verifyLedger<T extends LedgerEntry>(entries: T[]): Promise<LedgerCheck> {
  const sorted = [...entries].sort(ledgerOrder);
  let prev: string | null = null;
  for (let i = 0; i < sorted.length; i++) {
    const e = sorted[i];
    if ((e.prevHash ?? null) !== prev) return { intact: false, entries: sorted.length, row: i + 1, id: e.id, reason: "prevHash" };
    if (e.hash !== (await entryHash(e, prev))) return { intact: false, entries: sorted.length, row: i + 1, id: e.id, reason: "hash" };
    prev = e.hash;
  }
  return { intact: true, entries: sorted.length };
}
