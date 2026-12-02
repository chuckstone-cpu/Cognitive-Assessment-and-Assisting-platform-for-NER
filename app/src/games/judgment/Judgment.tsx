import { ArrowRight, Check } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { BigChoice, Button, PackImage, PatientScreen, iconByName, usePatientPrefs, useShortScreen } from "@/design";
import { makeRng } from "@/data/rng";
import { useLang, useSpeak, useSpeechStore, useT } from "@/i18n";
import type { Scenario } from "@/pack/types";
import type { GameResult, StepFrame } from "../types";
import { needsPrompt, scoreJudgment, type JudgmentPick } from "./score";

/** If the speech engine never reports the end of the question, the choices wake up after this long anyway. */
const ACTIVATE_FALLBACK_MS = 8000;

interface JudgmentProps {
  scenario: Scenario;
  frame: StepFrame;
  onDone: (result: GameResult) => void;
  /** Fixes the option order (debug views and screenshots). Without it the order is new on every play. */
  orderSeed?: string;
  /** Debug: open with the "anything else?" prompt showing and these options (in shown order) chosen. */
  debug?: { prompted: boolean; selected: number[] };
}

/**
 * Game 5, "Take care". The photo on top, the question spoken, up to four icon choices below.
 * Choices wake up once the question has been spoken (rule G5). First touch chooses and speaks; a second
 * touch unchooses. More than one may be chosen. If exactly one safe action was chosen, Done asks once
 * "anything else?" before finishing. Nothing is ever marked right or wrong.
 */
export function Judgment({ scenario, frame, onDone, orderSeed, debug }: JudgmentProps) {
  const lang = useLang();
  const { tr } = useT();
  const { sayText } = useSpeak();
  const short = useShortScreen();
  // Guardian setting S2 (larger pictures): at most two options on a screen, with Next between them.
  const { largerPictures, largerText } = usePatientPrefs();
  const perPage = largerPictures ? 2 : 4;
  const [optPage, setOptPage] = useState(0);
  const order = useMemo(() => {
    const idx = scenario.options.map((_, i) => i);
    return orderSeed ? makeRng(`judgment:${orderSeed}`).shuffle(idx) : makeRng(Math.floor(Math.random() * 2 ** 31)).shuffle(idx);
  }, [scenario, orderSeed]);

  const [prompted, setPrompted] = useState(debug?.prompted ?? false);
  const [picks, setPicks] = useState<Map<number, boolean>>(() => new Map((debug?.selected ?? []).map((i) => [order[i], false])));
  const [active, setActive] = useState(!!debug);
  const startedAt = useRef(performance.now());
  const readyAt = useRef<number | null>(null);
  const firstTouchAt = useRef<number | null>(null);

  // Rule G5: the question is spoken before the choices become active.
  const speaking = useSpeechStore((s) => s.speaking);
  const heard = useRef(false);
  useEffect(() => {
    if (speaking) heard.current = true;
    else if (heard.current && !active) {
      readyAt.current = performance.now();
      setActive(true);
    }
  }, [speaking, active]);
  useEffect(() => {
    const t = window.setTimeout(() => setActive(true), ACTIVATE_FALLBACK_MS);
    return () => window.clearTimeout(t);
  }, []);

  const question = { text: scenario.question[lang], lang };
  const speakQuestion = () => sayText(`judgment.${scenario.id}.question`, question.text, question.lang);

  const press = (optionIndex: number) => {
    if (!active) {
      speakQuestion();
      return;
    }
    firstTouchAt.current ??= performance.now();
    setPicks((m) => {
      const next = new Map(m);
      if (next.has(optionIndex)) next.delete(optionIndex);
      else {
        next.set(optionIndex, prompted);
        const o = scenario.options[optionIndex];
        sayText(`judgment.${scenario.id}.${optionIndex}`, o.label[lang], lang);
      }
      return next;
    });
  };

  const pickList = (): (JudgmentPick & { option: number })[] =>
    [...picks.entries()].map(([option, afterPrompt]) => ({ option, kind: scenario.options[option].kind, afterPrompt }));

  const done = () => {
    const list = pickList();
    if (!prompted && needsPrompt(list)) {
      setPrompted(true);
      return;
    }
    const s = scoreJudgment(list);
    const ready = readyAt.current ?? startedAt.current;
    const touch = firstTouchAt.current;
    onDone({
      correct: s.correct,
      responseTimeMs: Math.round(performance.now() - (touch !== null && touch < ready ? touch : ready)),
      answeredDuringSpeech: touch !== null && touch < ready,
      raw: {
        scenarioId: scenario.id,
        scored: !!scenario.scored,
        order: order.map((i) => scenario.options[i].label.en),
        picks: list.map((p) => ({ option: scenario.options[p.option].label.en, kind: p.kind, afterPrompt: p.afterPrompt })),
        prompted,
        score: s.score,
        keyPoints: s.keyPoints,
        extraPoints: s.extraPoints,
        unsafeChosen: s.unsafeChosen,
      },
    });
  };

  const doneLabel = tr("common.done");
  const tileWidth = short ? (largerPictures ? "230px" : "176px") : largerPictures ? "340px" : "270px";
  const shownOptions = order.slice(optPage * perPage, optPage * perPage + perPage);
  const lastOptPage = (optPage + 1) * perPage >= order.length;
  const nextLabel = tr("common.next");
  // Short screens: a shorter icon box so a label of up to three lines still fits above the bottom bar,
  // with a 176px minimum tile height (rule T1 at 1024x600).
  const iconHeight = short ? (largerText ? 60 : 80) : largerText ? 80 : 110;

  return (
    <PatientScreen
      screenKey={`judgment-${scenario.id}-${prompted ? "prompt" : "question"}-${optPage}`}
      instruction={prompted ? "judg.anythingElse" : undefined}
      instructionText={prompted ? undefined : question}
      speakKey={`judgment.${scenario.id}.question`}
      onHome={frame.onHome}
      onIdleRest={frame.onIdleRest}
      active={frame.active}
      progress={frame.progress}
      action={
        lastOptPage ? (
          <Button size="xl" icon={Check} lang={doneLabel.lang} onPress={() => (done(), largerPictures && setOptPage(0))}>
            {doneLabel.text}
          </Button>
        ) : (
          <Button size="xl" icon={ArrowRight} iconSide="right" lang={nextLabel.lang} onPress={() => setOptPage((p) => p + 1)}>
            {nextLabel.text}
          </Button>
        )
      }
    >
      <div
        data-screen="judgment"
        data-scenario={scenario.id}
        data-active={active}
        data-prompted={prompted}
        className={short ? "flex items-start justify-center gap-8" : "flex flex-col items-center gap-4"}
      >
        <div style={short ? { width: 128 } : { width: Math.round((200 * 4) / 3) }} data-scenario-photo={scenario.photo}>
          <PackImage id={scenario.photo} size="card" height={short ? 176 : 200} eager />
        </div>
        <div className="flex items-start justify-center gap-8">
          {shownOptions.map((optionIndex) => {
            const o = scenario.options[optionIndex];
            return (
              <div key={optionIndex} className="contents" data-kind={o.kind} data-icon={o.icon}>
                <BigChoice
                  icon={iconByName(o.icon)}
                  label={{ text: o.label[lang], lang }}
                  selected={picks.has(optionIndex)}
                  dimmed={!active}
                  width={tileWidth}
                  pictureHeight={iconHeight}
                  minHeight={short ? 176 : undefined}
                  onPress={() => press(optionIndex)}
                />
              </div>
            );
          })}
        </div>
      </div>
    </PatientScreen>
  );
}
