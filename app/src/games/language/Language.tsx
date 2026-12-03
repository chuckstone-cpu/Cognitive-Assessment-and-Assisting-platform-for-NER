import { Check, Mic, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { startListening, type Listener, type MicStatus } from "@/audio/microphone";
import { Button, HelperButton, PackImage, PatientScreen } from "@/design";
import { BurstCounter, F0_MAX, F0_MIN, type LiveFrame } from "@/engine/acoustic";
import { useT } from "@/i18n";
import type { GameResult, StepFrame } from "../types";

export const LISTEN_MS = 60_000;
export const MAX_NAMES = 8;

interface LanguageProps {
  cues: string[];
  frame: StepFrame;
  onDone: (result: GameResult) => void;
  /** Demo console switch: count names by itself, as if someone were speaking. */
  simulate: boolean;
  /** Voice consent is on and the microphone is not switched off in the patient's settings (S7). */
  voiceConsent: boolean;
  /** Debug: "cue" freezes with the cue photos showing; "listening" opens with them already gone. */
  debug?: "cue" | "listening";
}

/** The family member's view of the time left: a small ring, only inside the helper strip (rule H2). */
function TimeRing({ fraction }: { fraction: number }) {
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <svg width={48} height={48} viewBox="0 0 48 48" aria-hidden data-time-ring className="shrink-0">
      <circle cx={24} cy={24} r={r} fill="none" strokeWidth={6} style={{ stroke: "var(--c-line)" }} />
      <circle
        cx={24}
        cy={24}
        r={r}
        fill="none"
        strokeWidth={6}
        strokeDasharray={c}
        strokeDashoffset={c * fraction}
        transform="rotate(-90 24 24)"
        style={{ stroke: "var(--c-ink)" }}
      />
    </svg>
  );
}

/** Seconds of pitch shown in the helper's trace. */
const TRACE_FRAMES = 300;

/** The helper's live pitch trace: the last 3 seconds of voice pitch, on a log scale from 70 to 400 Hz (rule H2). */
function PitchTrace({ points }: { points: (number | null)[] }) {
  const w = 120;
  const h = 44;
  const y = (f: number) => h - 4 - ((Math.log(f) - Math.log(F0_MIN)) / (Math.log(F0_MAX) - Math.log(F0_MIN))) * (h - 8);
  const segments: string[] = [];
  let current = "";
  points.forEach((f, i) => {
    const x = (i / (TRACE_FRAMES - 1)) * w;
    if (f === null) {
      if (current) segments.push(current);
      current = "";
    } else current += `${current ? " L" : "M"}${x.toFixed(1)},${y(f).toFixed(1)}`;
  });
  if (current) segments.push(current);
  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      aria-hidden
      data-pitch-trace
      data-voiced={points.filter((p) => p !== null).length}
      className="shrink-0 rounded-small border border-line bg-card"
    >
      {segments.map((d, i) => (
        <path key={i} d={d} fill="none" strokeWidth={2.5} style={{ stroke: "var(--c-ink)" }} />
      ))}
    </svg>
  );
}

/**
 * Game 6, animal names (RUDAS language, 8 points). No transcription: words are counted, never recognised.
 * Three cue photos stay until the first name is counted, then fade (rule G6). A large calm microphone circle
 * breathes slowly, grows with the voice level, and swells a little at each counted name.
 * Counting (task B3): with voice consent, each speech burst longer than 250 ms after 200 ms of silence counts as
 * one name. The family member's "+1" stays; once used, the helper count overrides the microphone count. With no
 * consent, a denied or missing microphone, the helper count (or the demo's simulate mode) is all there is.
 * The same listening feeds the acoustic engine; only its numbers are handed back.
 * It runs for 60 seconds with no clock for the patient, or stops early at eight names, and ends quietly.
 */
export function Language({ cues, frame, onDone, simulate, voiceConsent, debug }: LanguageProps) {
  const { tr } = useT();
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(debug === "listening");
  const [pulse, setPulse] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(performance.now());
  const times = useRef<{ atMs: number; by: "helper" | "simulated" | "mic" }[]>([]);
  const finished = useRef(false);
  const usedHelper = useRef(false);
  const listener = useRef<Listener | null>(null);
  const [mic, setMic] = useState<MicStatus | "starting" | "off">(voiceConsent && !debug ? "starting" : "off");
  const micRef = useRef(mic);
  const [level, setLevel] = useState(0);
  const [trace, setTrace] = useState<(number | null)[]>(() => Array<number | null>(TRACE_FRAMES).fill(null));
  const live = useRef({ level: 0, trace: Array<number | null>(TRACE_FRAMES).fill(null), dirty: false });

  /** Once the helper has used "+1", only the helper's counts count (it overrides the microphone). */
  const counted = () => (usedHelper.current ? times.current.filter((t) => t.by === "helper") : times.current);

  const finish = (endedBy: "time" | "eight" | "done") => {
    if (finished.current) return;
    finished.current = true;
    const voice = listener.current?.stop() ?? null;
    const names = counted();
    const score = Math.min(MAX_NAMES, names.length);
    onDone({
      correct: score / MAX_NAMES,
      responseTimeMs: names[0]?.atMs ?? 0,
      helperAssisted: usedHelper.current,
      raw: {
        count: names.length,
        names,
        micCount: times.current.filter((t) => t.by === "mic").length,
        helperCount: times.current.filter((t) => t.by === "helper").length,
        score,
        simulated: names.some((t) => t.by === "simulated"),
        endedBy,
        durationMs: Math.round(performance.now() - startedAt.current),
        cues,
        mic: micRef.current === "starting" ? "off" : micRef.current,
        // The acoustic engine's numbers (section 9.3), or null. There is no audio here, only numbers.
        voice,
      },
    });
  };

  const countOne = (by: "helper" | "simulated" | "mic") => {
    if (finished.current) return;
    if (by === "helper") usedHelper.current = true;
    times.current.push({ atMs: Math.round(performance.now() - startedAt.current), by });
    const n = counted().length;
    setCount(n);
    setStarted(true);
    setPulse((p) => p + 1);
    if (n >= MAX_NAMES) finish("eight");
  };

  // The microphone, only with voice consent. It stops when the game ends or the screen goes away.
  useEffect(() => {
    if (!voiceConsent || debug) return;
    let cancelled = false;
    const words = new BurstCounter();
    const onFrame = (f: LiveFrame) => {
      const l = live.current;
      l.level = l.level * 0.7 + Math.min(1, f.rms * 10) * 0.3;
      l.trace.push(f.f0);
      l.trace.shift();
      l.dirty = true;
      if (words.frame(f.active)) countOne("mic");
    };
    // Started a tick later, so an effect that is set up and torn down at once (React's development check)
    // never asks for the microphone.
    const begin = window.setTimeout(() => {
      void startListening({ voiceConsent, onFrame }).then(({ status, listener: l }) => {
        if (cancelled || finished.current) {
          l?.stop();
          return;
        }
        listener.current = l;
        micRef.current = status;
        setMic(status);
      });
    }, 0);
    // Live displays are redrawn at most ten times a second.
    const paint = window.setInterval(() => {
      if (!live.current.dirty) return;
      live.current.dirty = false;
      setLevel(live.current.level);
      setTrace([...live.current.trace]);
    }, 100);
    return () => {
      cancelled = true;
      window.clearTimeout(begin);
      window.clearInterval(paint);
      listener.current?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voiceConsent, debug]);

  // The silent 60-second window.
  useEffect(() => {
    if (debug) return;
    const t = window.setInterval(() => {
      const e = performance.now() - startedAt.current;
      setElapsed(e);
      if (e >= LISTEN_MS) {
        window.clearInterval(t);
        finish("time");
      }
    }, 250);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Simulate mode: a name every 3 to 6 seconds.
  useEffect(() => {
    if (!simulate || debug) return;
    let t: number;
    const next = () => {
      t = window.setTimeout(() => {
        countOne("simulated");
        if (!finished.current) next();
      }, 3000 + Math.random() * 3000);
    };
    next();
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [simulate, debug]);

  const done = tr("common.done");
  const swell = pulse > 0;

  return (
    <PatientScreen
      screenKey="language"
      instruction="g6.instr"
      onHome={frame.onHome}
      onIdleRest={frame.onIdleRest}
      active={frame.active}
      progress={frame.progress}
      helper={
        <>
          <HelperButton icon={Plus} label={{ text: "+1", lang: "en" }} onPress={() => countOne("helper")} repeatGuardMs={250} />
          <TimeRing fraction={Math.min(1, elapsed / LISTEN_MS)} />
          {mic === "listening" && <PitchTrace points={trace} />}
        </>
      }
      action={
        <Button size="xl" icon={Check} lang={done.lang} onPress={() => finish("done")}>
          {done.text}
        </Button>
      }
    >
      <div
        data-screen={started ? "language-listening" : "language-cue"}
        data-count={count}
        data-mic-status={mic}
        data-level={level.toFixed(2)}
        className="flex flex-1 items-center justify-center gap-8"
      >
        {!started &&
          cues.map((id) => (
            <div key={id} style={{ width: "min(var(--choice-w), 270px)" }} className="transition-opacity duration-1000" data-cue={id}>
              <PackImage id={id} size="tile" showLabel eager />
            </div>
          ))}
        <div className="relative flex shrink-0 items-center justify-center" style={{ width: 230, height: 230 }}>
          <span
            key={pulse}
            aria-hidden
            className={`absolute inset-0 rounded-full bg-accent-soft ${swell ? "animate-[mic-swell_900ms_ease-out]" : ""}`}
          />
          <span aria-hidden className="absolute inset-3 animate-[mic-breathe_4s_ease-in-out_infinite] rounded-full border-[6px] border-accent" />
          {mic === "listening" && (
            // The live level ring: grows with the voice (spec section 8, game 6).
            <span
              aria-hidden
              data-level-ring
              className="absolute inset-3 rounded-full border-[8px] border-primary transition-transform duration-100"
              style={{ transform: `scale(${(1 + Math.min(0.3, level * 0.6)).toFixed(3)})`, opacity: level > 0.02 ? 0.9 : 0.25 }}
            />
          )}
          <span className="relative flex h-[160px] w-[160px] items-center justify-center rounded-full border-[3px] border-ink bg-card text-ink" data-mic>
            <Mic size={88} strokeWidth={2.5} aria-hidden />
          </span>
        </div>
      </div>
    </PatientScreen>
  );
}
