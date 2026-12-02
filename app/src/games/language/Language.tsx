import { Check, Mic, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button, HelperButton, PackImage, PatientScreen } from "@/design";
import { useT } from "@/i18n";
import type { GameResult, StepFrame } from "../types";

export const LISTEN_MS = 60_000;
export const MAX_NAMES = 8;

interface LanguageProps {
  cues: string[];
  frame: StepFrame;
  onDone: (result: GameResult) => void;
  /** Demo console switch: count names by itself, as if someone were speaking (Phase A has no microphone). */
  simulate: boolean;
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

/**
 * Game 6, animal names (RUDAS language, 8 points). Phase A form: no microphone and no transcription.
 * Three cue photos stay until the first name is counted, then fade (rule G6). A large calm microphone circle
 * breathes slowly and swells a little at each counted name. Names are counted by the family member with "+1"
 * in the helper strip, or by the demo console's simulate mode. It runs for 60 seconds with no clock for the
 * patient, or stops early at eight names, and ends quietly.
 */
export function Language({ cues, frame, onDone, simulate, debug }: LanguageProps) {
  const { tr } = useT();
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(debug === "listening");
  const [pulse, setPulse] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef(performance.now());
  const times = useRef<{ atMs: number; by: "helper" | "simulated" }[]>([]);
  const finished = useRef(false);
  const usedHelper = useRef(false);

  const finish = (endedBy: "time" | "eight" | "done") => {
    if (finished.current) return;
    finished.current = true;
    const score = Math.min(MAX_NAMES, times.current.length);
    onDone({
      correct: score / MAX_NAMES,
      responseTimeMs: times.current[0]?.atMs ?? 0,
      helperAssisted: usedHelper.current,
      raw: {
        count: times.current.length,
        names: times.current,
        score,
        simulated: times.current.some((t) => t.by === "simulated"),
        endedBy,
        durationMs: Math.round(performance.now() - startedAt.current),
        cues,
      },
    });
  };

  const countOne = (by: "helper" | "simulated") => {
    if (finished.current) return;
    if (by === "helper") usedHelper.current = true;
    times.current.push({ atMs: Math.round(performance.now() - startedAt.current), by });
    setCount(times.current.length);
    setStarted(true);
    setPulse((p) => p + 1);
    if (times.current.length >= MAX_NAMES) finish("eight");
  };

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
        </>
      }
      action={
        <Button size="xl" icon={Check} lang={done.lang} onPress={() => finish("done")}>
          {done.text}
        </Button>
      }
    >
      <div data-screen={started ? "language-listening" : "language-cue"} data-count={count} className="flex flex-1 items-center justify-center gap-8">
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
          <span className="relative flex h-[160px] w-[160px] items-center justify-center rounded-full border-[3px] border-ink bg-card text-ink" data-mic>
            <Mic size={88} strokeWidth={2.5} aria-hidden />
          </span>
        </div>
      </div>
    </PatientScreen>
  );
}
