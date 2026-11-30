import { create } from "zustand";
import { assamPack } from "./assam";
import type { Pack, PackAsset } from "./types";

export type * from "./types";

// Adding a state means adding one entry here (task D1).
const packs: Record<string, Pack> = { [assamPack.id]: assamPack };

/** The pack the app starts with. */
export const defaultPack: Pack = assamPack;

interface PackState {
  packId: string;
  setPackId: (id: string) => void;
}

const usePackStore = create<PackState>((set) => ({
  packId: assamPack.id,
  setPackId: (packId) => {
    if (packs[packId]) set({ packId });
  },
}));

/** The active state pack. Feature, game and engine code reads all state-specific content from here. */
export function usePack(): Pack {
  return packs[usePackStore((s) => s.packId)];
}

/** Public URL of a pack photograph. */
export function assetUrl(pack: Pack, asset: PackAsset): string {
  return `${import.meta.env.BASE_URL}packs/${pack.id}/img/${asset.file}`;
}
