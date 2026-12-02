import { ArrowRight, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { BigChoice, Button, HelperButton, PackImage, PatientScreen, usePatientPrefs } from "@/design";
import { useLang, useSpeak, useT } from "@/i18n";
import { usePack } from "@/pack";
import type { GameResult, StepFrame } from "../types";
import type { MemoryItem } from "./item";

/** Rule G1 / M3: each picture stays 3 seconds (the spec's 2.5 s is overruled by the elderly guidelines). */
export const SHOW_MS = 3000;
const MAX_REPEATS = 3;

type LearnPhase = { kind: "show"; index: number } | { kind: "tap" };

interface LearnProps {
  item: MemoryItem;
  frame: StepFrame;
  onDone: (result: GameResult) => void;
  /** Debug states for the audit and screenshots: freeze on one picture, or open the tapping screen. */
  debug?: { phase: "show"; index: number } | { phase: "tap" };
}

/**
 * Game 1 part A: the market list. Four pictures one at a time with the word spoken, then all four together.
 * The person touches each one once to hear it again; Next appears when all four have been touched.
 */
export function MemoryLearn({ item, frame, onDone, debug }: LearnProps) {
  const pack = usePack();
  const lang = useLang();
  const { tr } = useT();
  const { sayText, stop } = useSpeak();
  const prefs = usePatientPrefs();
  const [phase, setPhase] = useState<LearnPhase>(
    debug ? (debug.phase === "show" ? { kind: "show", index: debug.index } : { kind: "tap" }) : { kind: "show", index: 0 },
  );
  const [touched, setTouched] = useState<string[]>([]);
  const [repeats, setRepeats] = useState(0);
  const touchLog = useRef<{ id: string; atMs: number }[]>([]);
  const startedAt = useRef(performance.now());

  const label = (id: string) => {
    const a = pack.assets[id];
    return lang === "as" ? { text: a.label_as, lang: "as" as const } : { text: a.label_en, lang: "en" as const };
  };
  const sayLabel = (id: string) => {
    const l = label(id);
    sayText(`asset.${id}`, l.text, l.lang);
  };

  // The demonstration: the only thing in the patient area that moves on its own (rule M2), and it can be replayed.
  useEffect(() => {
    if (phase.kind !== "show") return;
    sayLabel(item.targets[phase.index]);
    if (debug) return;
    const t = window.setTimeout(() => {
      setPhase(phase.index + 1 < item.targets.length ? { kind: "show", index: phase.index + 1 } : { kind: "tap" });
    }, SHOW_MS);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const touch = (id: string) => {
    sayLabel(id);
    touchLog.current.push({ id, atMs: Math.round(performance.now() - startedAt.current) });
    setTouched((t) => (t.includes(id) ? t : [...t, id]));
  };

  const showAgain = () => {
    stop();
    setRepeats((r) => r + 1);
    setTouched([]);
    setTapPage(0);
    setPhase({ kind: "show", index: 0 });
  };

  const allTouched = touched.length === item.targets.length;
  // Guardian setting S2 (larger pictures): at most two to choose from on a screen.
  const perPage = prefs.largerPictures ? 2 : item.targets.length;
  const [tapPage, setTapPage] = useState(0);
  const visibleTargets = item.targets.slice(tapPage * perPage, tapPage * perPage + perPage);
  const pageTouched = visibleTargets.every((id) => touched.includes(id));
  const lastTapPage = (tapPage + 1) * perPage >= item.targets.length;
  const next = tr("common.next");

  if (phase.kind === "show") {
    const id = item.targets[phase.index];
    return (
      <PatientScreen
        screenKey={`learn-show-${phase.index}-${repeats}`}
        instruction="g1.learn"
        speakOnArrival={false}
        onHome={frame.onHome}
        onIdleRest={frame.onIdleRest}
        active={frame.active}
        progress={frame.progress}
      >
        <div data-screen="learn-show" data-show-index={phase.index} className="flex flex-1 items-start justify-center">
          <div className="rounded-large border-[3px] border-ink bg-card p-2" style={{ width: "var(--choice-w)" }}>
            <PackImage id={id} size="tile" showLabel eager />
          </div>
        </div>
      </PatientScreen>
    );
  }

  return (
    <PatientScreen
      screenKey={`learn-tap-${repeats}-${tapPage}`}
      instruction="g1.tapEach"
      onHome={frame.onHome}
      onIdleRest={frame.onIdleRest}
        active={frame.active}
      progress={frame.progress}
      helper={repeats < MAX_REPEATS ? <HelperButton icon={RotateCcw} label={tr("common.again")} onPress={showAgain} /> : undefined}
      action={
        pageTouched && !lastTapPage ? (
          <Button size="xl" icon={ArrowRight} iconSide="right" lang={next.lang} onPress={() => setTapPage((p) => p + 1)}>
            {next.text}
          </Button>
        ) : allTouched ? (
          <Button
            size="xl"
            icon={ArrowRight}
            iconSide="right"
            lang={next.lang}
            onPress={() =>
              onDone({
                correct: 1,
                responseTimeMs: Math.round(performance.now() - startedAt.current),
                helperAssisted: repeats > 0,
                raw: { part: "learn", setId: item.setId, band: item.band, targets: item.targets, repeats, touches: touchLog.current },
              })
            }
          >
            {next.text}
          </Button>
        ) : undefined
      }
    >
      <div data-screen="learn-tap" className="flex items-start justify-center gap-8">
        {visibleTargets.map((id) => (
          <BigChoice key={id} assetId={id} selected={touched.includes(id)} onPress={() => touch(id)} />
        ))}
      </div>
    </PatientScreen>
  );
}
