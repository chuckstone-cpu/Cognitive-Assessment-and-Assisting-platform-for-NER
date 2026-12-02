import { Check } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { Button, PackImage, PatientScreen, useContentHeight, usePatientPrefs } from "@/design";
import { useT } from "@/i18n";
import type { GameResult, StepFrame } from "../types";
import { drumMetrics, scoreDrum, type DrumTap, type Pad } from "./metrics";
import { drumThump } from "./sound";

export const BEAT_MS = 600; // 100 beats per minute
export const DEMO_BEATS = 6;
export const PLAY_MS = 10_000;
export const GUIDE_MS = 3000;
const LEAD_IN_MS = 1000;

interface DrumProps {
  picture: string;
  frame: StepFrame;
  onDone: (result: GameResult) => void;
  /** Debug: freeze the demonstration with the left pad lit, or open the tapping screen. */
  debug?: "demo" | "play";
}

function DrumPad({ pad, size, lit, guide, onTap }: { pad: Pad; size: number; lit: boolean; guide: boolean; onTap: (pad: Pad) => void }) {
  const down = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    onTap(pad);
  };
  return (
    <div
      role="button"
      aria-label={pad}
      data-touch
      data-pad={pad}
      data-lit={lit}
      onPointerDown={down}
      onContextMenu={(e) => e.preventDefault()}
      style={{ width: size, height: size, touchAction: "none" }}
      className={`relative flex shrink-0 select-none items-center justify-center rounded-full border-[14px] border-primary bg-accent-soft transition-transform duration-200 ease-out ${
        lit ? "scale-[1.04] shadow-[0_0_0_10px_var(--c-accent)]" : guide ? "shadow-[0_0_0_6px_var(--c-accent-soft)]" : ""
      }`}
    >
      <span className="rounded-full bg-ink" style={{ width: size * 0.36, height: size * 0.36 }} />
    </div>
  );
}

/**
 * Game 3, the drum beat. A demonstration alternates the two pads at 100 bpm for six beats with a soft drum
 * sound; then the person beats both drums in turn. The ten seconds start at the first beat and end quietly.
 * Any touch anywhere on a pad counts, and two fingers at once are two beats (rule G3).
 * Touchscreen proxy for the RUDAS fist-palm alternation (see the clinic tooltip).
 */
export function Drum({ picture, frame, onDone, debug }: DrumProps) {
  const { tr } = useT();
  const [phase, setPhase] = useState<"demo" | "play">(debug === "play" ? "play" : "demo");
  const [lit, setLit] = useState<Pad | null>(debug === "demo" ? "left" : null);
  const [guide, setGuide] = useState<Pad | null>(null);
  const taps = useRef<DrumTap[]>([]);
  const [tapCount, setTapCount] = useState(0);
  const playStart = useRef(0);
  const firstTap = useRef<number | null>(null);
  const finished = useRef(false);
  const endTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(endTimer.current), []);
  const avail = useContentHeight();
  const largerText = usePatientPrefs().largerText;
  const padSize = Math.max(176, Math.min(300, avail - (largerText ? 12 : 0)));
  const showPicture = avail - padSize - 16 >= 100;

  // Demonstration: left, right, left, right... at walking pace, then the person's turn. After a short lead-in
  // while the new screen settles, each beat is timed from the one before, so a late beat is only late and the
  // beats never bunch up to catch up.
  useEffect(() => {
    if (phase !== "demo" || debug) return;
    let beat = 0;
    let timer: number;
    const tick = () => {
      if (beat >= DEMO_BEATS) {
        setLit(null);
        setPhase("play");
        return;
      }
      setLit(beat % 2 === 0 ? "left" : "right");
      drumThump(0.5);
      beat++;
      timer = window.setTimeout(tick, BEAT_MS);
    };
    timer = window.setTimeout(tick, LEAD_IN_MS);
    return () => window.clearTimeout(timer);
  }, [phase, debug]);

  // The play phase: a faint guide pulse for the first three seconds.
  useEffect(() => {
    if (phase !== "play") return;
    playStart.current = performance.now();
    let beat = 0;
    const timer = window.setInterval(() => {
      if (performance.now() - playStart.current >= GUIDE_MS) {
        window.clearInterval(timer);
        setGuide(null);
        return;
      }
      setGuide(beat % 2 === 0 ? "left" : "right");
      beat++;
    }, BEAT_MS);
    return () => window.clearInterval(timer);
  }, [phase]);

  const finish = () => {
    if (finished.current) return;
    finished.current = true;
    const m = drumMetrics(taps.current);
    const score = scoreDrum(m);
    onDone({
      correct: score / 2,
      responseTimeMs: firstTap.current === null ? 0 : Math.round(firstTap.current),
      raw: { taps: taps.current, metrics: m, score, beatMs: BEAT_MS, demoBeats: DEMO_BEATS, playMs: PLAY_MS },
    });
  };

  const tap = (pad: Pad) => {
    if (phase !== "play" || finished.current) return;
    const t = Math.round(performance.now() - playStart.current);
    taps.current.push({ pad, t });
    setTapCount(taps.current.length);
    drumThump();
    setLit(pad);
    window.setTimeout(() => setLit((l) => (l === pad ? null : l)), 150);
    if (firstTap.current === null) {
      firstTap.current = t;
      endTimer.current = window.setTimeout(finish, PLAY_MS); // ends quietly (rule M1)
    }
  };

  const done = tr("common.done");
  return (
    <PatientScreen
      screenKey={`drum-${phase}`}
      instruction={phase === "demo" ? "g3.watch" : "g3.play"}
      onHome={frame.onHome}
      onIdleRest={frame.onIdleRest}
      active={frame.active}
      progress={frame.progress}
      action={
        phase === "play" ? (
          <Button size="xl" icon={Check} lang={done.lang} onPress={finish}>
            {done.text}
          </Button>
        ) : undefined
      }
    >
      <div data-screen={`drum-${phase}`} data-taps={tapCount} className="flex flex-col items-center gap-4">
        {showPicture && (
          <div style={{ width: 160 }}>
            <PackImage id={picture} size="card" height={110} eager />
          </div>
        )}
        <div className="flex items-center gap-16">
          <DrumPad pad="left" size={padSize} lit={lit === "left"} guide={guide === "left"} onTap={tap} />
          <DrumPad pad="right" size={padSize} lit={lit === "right"} guide={guide === "right"} onTap={tap} />
        </div>
      </div>
    </PatientScreen>
  );
}
