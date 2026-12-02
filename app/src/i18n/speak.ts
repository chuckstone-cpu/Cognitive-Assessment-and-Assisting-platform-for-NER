import { create } from "zustand";
import type { Lang } from "@/pack/types";

// speak() (01_BUILD_SPEC section 6.8, 04_ELDERLY_UI_GUIDELINES rules A1 to A4).
// Assamese: a recorded clip packs/<pack>/audio/<key>.mp3 if it exists, else a browser voice for as-IN,
// else bn-IN, else silence. English: a browser English voice (en-IN first), else silence.
// Text is always on screen, so silence still leaves the screen usable (rule A8).
// Never blocks the UI: everything here is fire-and-forget.

export type VoiceKind = "recording" | "as-IN" | "bn-IN" | "en" | "none";

interface SpeechState {
  speaking: boolean;
  /** The voice the last prompt used. The demo console shows it, with SIMULATED when it is not Assamese. */
  voice: { kind: VoiceKind; name?: string } | null;
}

export const useSpeechStore = create<SpeechState>(() => ({ speaking: false, voice: null }));

let prefs = { rate: 0.85, volume: 0.8, vibrate: false }; // rule A2: about 0.85 of normal speed

/** Guardian settings S4 (slower speech: 0.7) and S5 (louder, and a buzz at every prompt). */
export function setSpeechPrefs(p: { slower: boolean; louder: boolean }): void {
  prefs = { rate: p.slower ? 0.7 : 0.85, volume: p.louder ? 1 : 0.8, vibrate: p.louder };
}

/** For the demo console and tests: what speech is currently set to. */
export function getSpeechPrefs() {
  return { ...prefs };
}
const PAUSE_MS = 300; // rule A2

const recordingCache = new Map<string, Promise<boolean>>();
let audio: HTMLAudioElement | null = null;
let timer: number | undefined;
let token = 0;

function recordingUrl(packId: string, key: string): string {
  return `${import.meta.env.BASE_URL}packs/${packId}/audio/${encodeURIComponent(key)}.mp3`;
}

/** The dev server answers a missing file with the app page, so check the content type, not just the status. */
function hasRecording(url: string): Promise<boolean> {
  let found = recordingCache.get(url);
  if (!found) {
    found = fetch(url, { method: "HEAD" })
      .then((r) => r.ok && (r.headers.get("content-type") ?? "").startsWith("audio/"))
      .catch(() => false);
    recordingCache.set(url, found);
  }
  return found;
}

function loadVoices(): Promise<SpeechSynthesisVoice[]> {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
  if (!synth) return Promise.resolve([]);
  const now = synth.getVoices();
  if (now.length) return Promise.resolve(now);
  return new Promise((resolve) => {
    const done = () => {
      synth.removeEventListener("voiceschanged", done);
      resolve(synth.getVoices());
    };
    synth.addEventListener("voiceschanged", done);
    window.setTimeout(done, 1000);
  });
}

function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): { voice: SpeechSynthesisVoice; kind: VoiceKind } | null {
  const find = (prefix: string) => voices.find((v) => v.lang.replace("_", "-").toLowerCase().startsWith(prefix));
  if (lang === "en") {
    const en = find("en-in") ?? find("en");
    return en ? { voice: en, kind: "en" } : null;
  }
  const as = find("as");
  if (as) return { voice: as, kind: "as-IN" };
  const bn = find("bn-in") ?? find("bn");
  return bn ? { voice: bn, kind: "bn-IN" } : null;
}

function finish(mine: number, voice?: SpeechState["voice"]) {
  if (voice) useSpeechStore.setState({ voice });
  if (mine === token) useSpeechStore.setState({ speaking: false });
}

/** Stops any prompt that is playing or about to play (rule A4: a touch stops the speech). */
export function stopSpeaking(): void {
  token++;
  window.clearTimeout(timer);
  audio?.pause();
  audio = null;
  try {
    window.speechSynthesis?.cancel();
  } catch {
    // No speech engine.
  }
  useSpeechStore.setState({ speaking: false });
}

export function speak(opts: { packId: string; key: string; text: string; lang: Lang }): void {
  stopSpeaking();
  const mine = ++token;
  // Browsers refuse vibration before the first touch on the page, so only ask once there has been one.
  if (prefs.vibrate && (navigator.userActivation?.hasBeenActive ?? true)) {
    try {
      navigator.vibrate?.(60);
    } catch {
      // No vibration here.
    }
  }
  useSpeechStore.setState({ speaking: true });
  timer = window.setTimeout(async () => {
    try {
      if (opts.lang === "as") {
        const url = recordingUrl(opts.packId, opts.key);
        if (await hasRecording(url)) {
          if (mine !== token) return;
          const clip = new Audio(url);
          clip.volume = prefs.volume;
          clip.playbackRate = prefs.rate / 0.85;
          audio = clip;
          clip.onended = clip.onerror = () => finish(mine);
          useSpeechStore.setState({ voice: { kind: "recording" } });
          await clip.play().catch(() => finish(mine));
          return;
        }
      }
      const voices = await loadVoices();
      if (mine !== token) return;
      const picked = pickVoice(voices, opts.lang);
      if (!picked) {
        finish(mine, { kind: "none" });
        return;
      }
      const u = new SpeechSynthesisUtterance(opts.text);
      u.voice = picked.voice;
      u.lang = picked.voice.lang;
      u.rate = prefs.rate;
      u.volume = prefs.volume;
      u.onend = u.onerror = () => finish(mine);
      useSpeechStore.setState({ voice: { kind: picked.kind, name: picked.voice.name } });
      window.speechSynthesis.speak(u);
    } catch {
      finish(mine, { kind: "none" });
    }
  }, PAUSE_MS);
}
