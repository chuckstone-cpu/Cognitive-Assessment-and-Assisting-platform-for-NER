import { ArrowRight, Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BigChoice, Button, PatientScreen } from "@/design";
import { makeRng } from "@/data/rng";
import { useSpeak, useSpeechStore, useT } from "@/i18n";
import type { GameResult, StepFrame } from "../types";
import type { MemoryItem } from "./item";
import { scoreRecall } from "./score";

/** Short screens (1024x600) cannot hold two rows of tiles inside the fixed zones: they page the eight as 4 + 4. */
function useShortScreen(): boolean {
  const query = "(max-height: 700px)";
  const [short, setShort] = useState(() => typeof window !== "undefined" && window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setShort(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return short;
}

interface RecallProps {
  item: MemoryItem;
  frame: StepFrame;
  /** Seeds the shuffle, so a session's order is fixed and repeatable. */
  seed: string;
  onDone: (result: GameResult) => void;
  /** Debug state: pre-select this many tiles (in shuffled order). */
  debugSelected?: number;
}

/**
 * Game 1 part B: "What did we need to buy?" Eight tiles (four targets, four distractors) in shuffled order.
 * Touch to choose, touch again to unchoose. Done is always there; nothing is marked right or wrong.
 */
export function MemoryRecall({ item, frame, seed, onDone, debugSelected }: RecallProps) {
  const { tr } = useT();
  const { stop } = useSpeak();
  const short = useShortScreen();
  const order = useMemo(() => makeRng(`recall:${seed}`).shuffle([...item.targets, ...item.distractors]), [item, seed]);
  const [selected, setSelected] = useState<string[]>(() => order.slice(0, debugSelected ?? 0));
  const [page, setPage] = useState(0);

  // Rule A4: response time runs from the end of the first playback of the question, or from the first touch.
  const mountedAt = useRef(performance.now());
  const readyAt = useRef<number | null>(null);
  const firstTouchAt = useRef<number | null>(null);
  const speaking = useSpeechStore((s) => s.speaking);
  const heardStart = useRef(false);
  useEffect(() => {
    if (speaking) heardStart.current = true;
    else if (heardStart.current && readyAt.current === null) readyAt.current = performance.now();
  }, [speaking]);

  const toggle = (id: string) => {
    stop();
    firstTouchAt.current ??= performance.now();
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  const finish = () => {
    const now = performance.now();
    const ready = readyAt.current ?? mountedAt.current;
    const touch = firstTouchAt.current;
    const from = touch !== null && touch < ready ? touch : ready;
    const s = scoreRecall(item, selected);
    onDone({
      correct: s.correct,
      responseTimeMs: Math.round(now - from),
      answeredDuringSpeech: touch !== null && readyAt.current === null ? true : touch !== null && touch < ready,
      raw: {
        part: "recall",
        setId: item.setId,
        band: item.band,
        scored: item.scored,
        targets: item.targets,
        distractors: item.distractors,
        order,
        selected,
        hits: s.hits,
        falseSelections: s.falseSelections,
        score: s.score,
        paged: short,
      },
    });
  };

  const done = tr("common.done");
  const next = tr("common.next");
  const pages = short ? [order.slice(0, 4), order.slice(4)] : [order];
  const visible = pages[page];
  const lastPage = page === pages.length - 1;

  const action = lastPage ? (
    <Button size="xl" icon={Check} lang={done.lang} onPress={finish}>
      {done.text}
    </Button>
  ) : (
    <Button size="xl" icon={ArrowRight} iconSide="right" lang={next.lang} onPress={() => setPage((p) => p + 1)}>
      {next.text}
    </Button>
  );

  return (
    <PatientScreen
      screenKey={`recall-${page}-${short ? "paged" : "grid"}`}
      instruction="g1.recall"
      speakOnArrival={page === 0}
      onHome={frame.onHome}
      onIdleRest={frame.onIdleRest}
        active={frame.active}
      progress={frame.progress}
      action={action}
    >
      {short ? (
        <div data-screen="recall" data-recall-page={page} className="flex items-start justify-center gap-8">
          {visible.map((id) => (
            <BigChoice key={id} assetId={id} selected={selected.includes(id)} onPress={() => toggle(id)} />
          ))}
        </div>
      ) : (
        // 4 x 2 grid (rule P6). 40px gaps so a selected tile (enlarged 4%) still keeps 24px clear of its neighbours;
        // 270px wide so labels stay on one line; a 128px wide-crop picture so both rows fit above the bottom bar.
        <div data-screen="recall" data-recall-grid className="grid grid-cols-4 gap-10">
          {visible.map((id) => (
            <BigChoice key={id} assetId={id} width="270px" pictureHeight={128} selected={selected.includes(id)} onPress={() => toggle(id)} />
          ))}
        </div>
      )}
    </PatientScreen>
  );
}
