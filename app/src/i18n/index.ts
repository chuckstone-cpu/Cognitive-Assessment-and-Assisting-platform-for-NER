import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { usePack } from "@/pack";
import type { Lang } from "@/pack/types";
import { speak, stopSpeaking, useSpeechStore } from "./speak";

export { speak, stopSpeaking, useSpeechStore, setSpeechPrefs, getSpeechPrefs, type VoiceKind } from "./speak";

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

/** The current language, kept across reloads. If storage is blocked it still works, without remembering. */
export const useLangStore = create<LangState>()(
  persist((set) => ({ lang: "as", setLang: (lang) => set({ lang }) }), {
    name: "xoworoni.lang",
    storage: createJSONStorage(() => localStorage),
    partialize: (s) => ({ lang: s.lang }),
  }),
);

if (typeof document !== "undefined") {
  document.documentElement.lang = useLangStore.getState().lang;
  useLangStore.subscribe((s) => {
    document.documentElement.lang = s.lang;
  });
}

export function useLang(): Lang {
  return useLangStore((s) => s.lang);
}

const TODO_AS = "TODO-AS";

export interface Translated {
  text: string;
  /** The language the text is really in (English when the Assamese is still TODO-AS). */
  lang: Lang;
}

/**
 * Returns t(key, vars): the pack string for the current language.
 * A missing key shows as [key] so it is caught in screenshots.
 */
export function useT() {
  const pack = usePack();
  const lang = useLang();

  const tr = (key: string, vars?: Record<string, string>): Translated => {
    const entry = pack.strings[key];
    if (!entry) return { text: `[${key}]`, lang: "en" };
    const useEnglish = lang === "en" || entry.as === TODO_AS;
    let text = useEnglish ? entry.en : entry.as;
    for (const [name, value] of Object.entries(vars ?? {})) text = text.split(`{${name}}`).join(value);
    return { text, lang: useEnglish ? "en" : "as" };
  };
  const t = (key: string, vars?: Record<string, string>): string => tr(key, vars).text;

  return { t, tr, lang };
}

/** say(key) speaks a pack string in the current language; speaking is true while it plays. */
export function useSpeak() {
  const pack = usePack();
  const { tr } = useT();
  const speaking = useSpeechStore((s) => s.speaking);
  const say = (key: string, vars?: Record<string, string>) => {
    const { text, lang } = tr(key, vars);
    speak({ packId: pack.id, key, text, lang, recorded: pack.audioClips.includes(key) });
  };
  /** Speaks text that is not a pack string key, such as a picture label. key names a possible recording. */
  const sayText = (key: string, text: string, lang: "as" | "en") => speak({ packId: pack.id, key, text, lang, recorded: pack.audioClips.includes(key) });
  return { say, sayText, stop: stopSpeaking, speaking };
}
