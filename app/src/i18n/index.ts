import { create } from "zustand";
import type { Lang } from "@/pack/types";

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

// Task A3 adds persistence, t() and the language toggle.
export const useLangStore = create<LangState>((set) => ({
  lang: "as",
  setLang: (lang) => set({ lang }),
}));

export function useLang(): Lang {
  return useLangStore((s) => s.lang);
}
