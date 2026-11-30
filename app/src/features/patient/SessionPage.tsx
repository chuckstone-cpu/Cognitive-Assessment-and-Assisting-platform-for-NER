import { ArrowRight, Check, Play, PersonStanding } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, FlowerRow, IconTile, PackImage, PatientScreen, iconByName } from "@/design";
import { demoNow, finishSession, makeRng, saveStep, startLiveSession, timeKey, useCurrentPatient, type SessionRow } from "@/data";
import { dotStates, flowersThrough, memory, STEPS, type GameResult, type Phase, type StepFrame } from "@/games";
import { useT } from "@/i18n";
import { usePack } from "@/pack";
import type { PictureRef } from "@/pack/types";
import { RestScreen } from "./RestScreen";

// Today's session (01_BUILD_SPEC section 7.3): seven steps in the RUDAS order, each with an intro panel,
// the game, and an outro panel. Nothing advances on its own; there is no score between steps.

const LONG_SESSION_MS = 15 * 60_000; // rule M5

type Overlay = null | "leave" | "rest";

interface RunState {
  stepIndex: number;
  phase: Phase;
  overlay: Overlay;
  /** Debug: open the memory game at this sub-state. */
  memoryDebug?: "show" | "tap" | "recall" | "recall3";
}

/**
 * ?state= opens any point directly, for the audit and the screenshot script. Debug sessions are not saved.
 *   intro-<step>, play-<step>, outro-<step>  (step ids from games/steps.ts)
 *   learn-show, learn-all, recall, recall-3, leave, rest
 *   &set=S3 picks the memory set for the debug states.
 */
function parseDebug(state: string | null): RunState | null {
  if (!state) return null;
  const index = (id: string) => STEPS.findIndex((s) => s.id === id);
  const recall = index("memoryRecall");
  const fixed: Record<string, RunState> = {
    "learn-show": { stepIndex: 0, phase: "play", overlay: null, memoryDebug: "show" },
    "learn-all": { stepIndex: 0, phase: "play", overlay: null, memoryDebug: "tap" },
    recall: { stepIndex: recall, phase: "play", overlay: null, memoryDebug: "recall" },
    "recall-3": { stepIndex: recall, phase: "play", overlay: null, memoryDebug: "recall3" },
    leave: { stepIndex: 1, phase: "intro", overlay: "leave" },
    rest: { stepIndex: 1, phase: "intro", overlay: "rest" },
  };
  if (fixed[state]) return fixed[state];
  const m = state.match(/^(intro|play|outro)-(\w+)$/);
  if (m && index(m[2]) >= 0) return { stepIndex: index(m[2]), phase: m[1] as Phase, overlay: null };
  return null;
}

function GamePicture({ picture }: { picture: PictureRef }) {
  return (
    <div style={{ width: "var(--choice-w)" }}>
      {picture.kind === "asset" ? <PackImage id={picture.id} size="tile" eager /> : <IconTile icon={iconByName(picture.icon) ?? PersonStanding} />}
    </div>
  );
}

export function SessionPage() {
  const pack = usePack();
  const navigate = useNavigate();
  const { tr } = useT();
  const [params] = useSearchParams();
  const debug = useMemo(() => parseDebug(params.get("state")), [params]);
  const { patientId, patient } = useCurrentPatient();

  const [run, setRun] = useState<RunState>(debug ?? { stepIndex: 0, phase: "intro", overlay: null });
  const [session, setSession] = useState<SessionRow | null>(null);
  const stepStartedAt = useRef<string>(timeKey(demoNow()));
  const startedAtMs = useRef(Date.now());
  const restOffered = useRef(false);
  const creating = useRef(false);

  // Start a real session (saved as it goes) unless this is a debug view.
  useEffect(() => {
    if (debug || patient === undefined || creating.current) return;
    creating.current = true;
    if (patient) void startLiveSession(patientId).then(setSession);
  }, [debug, patient, patientId]);

  // Rule M8: keep the screen awake during a session.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, []);

  // The memory item: the scored set for a weekly check, a rotating practice set otherwise.
  const item = useMemo(() => {
    if (debug || !session) return memory.fixedMemoryItem(pack.memorySets, params.get("set"));
    return memory.chooseMemoryItem(pack.memorySets, { kind: session.kind, today: session.date, rng: makeRng(session.id) });
  }, [debug, session, pack.memorySets, params]);

  const step = STEPS[run.stepIndex];
  const covered = run.overlay !== null;

  const go = (patch: Partial<RunState>) => setRun((r) => ({ ...r, ...patch }));

  const stepDone = async (result: GameResult | null) => {
    if (session) {
      const endedAt = timeKey(demoNow());
      const recall = step.id === "memoryRecall" && result;
      await saveStep(
        session.id,
        { stepId: step.id, gameId: step.game, startedAt: stepStartedAt.current, endedAt, result, helperAssisted: !!result?.helperAssisted },
        {
          flower: step.flower,
          ...(recall
            ? {
                domain: "memory" as const,
                domainResult: {
                  score: (result.raw.score as number) ?? 0,
                  items: 1,
                  correct: result.raw.hits as number,
                  medianRtMs: result.responseTimeMs,
                },
              }
            : {}),
        },
      );
    }
    go({ phase: "outro" });
  };

  const nextStep = async () => {
    const last = run.stepIndex === STEPS.length - 1;
    if (last) {
      if (session) await finishSession(session.id);
      navigate("/p/done");
      return;
    }
    const long = Date.now() - startedAtMs.current > LONG_SESSION_MS && !restOffered.current;
    if (long) restOffered.current = true;
    go({ stepIndex: run.stepIndex + 1, phase: "intro", overlay: long ? "rest" : null, memoryDebug: undefined });
  };

  const frame: StepFrame = {
    progress: { states: dotStates(run.stepIndex, run.phase) },
    onHome: () => go({ overlay: "leave" }),
    onIdleRest: () => go({ overlay: "rest" }),
    active: !covered,
  };
  const screenBase = { onHome: frame.onHome, onIdleRest: frame.onIdleRest, progress: frame.progress, active: frame.active };

  let body: JSX.Element;
  if (run.phase === "intro") {
    const ready = tr("common.ready");
    const title = tr(step.titleKey);
    body = (
      <PatientScreen
        screenKey={`intro-${step.id}`}
        instruction={step.introKey}
        {...screenBase}
        action={
          <Button
            size="xl"
            icon={Play}
            lang={ready.lang}
            onPress={() => {
              stepStartedAt.current = timeKey(demoNow());
              go({ phase: "play" });
            }}
          >
            {ready.text}
          </Button>
        }
      >
        <div data-screen="intro" data-step={step.id} className="flex flex-1 items-center justify-center gap-12">
          <GamePicture picture={pack.gamePictures[step.game]} />
          <p lang={title.lang} className="p-title max-w-[480px] text-ink">
            {title.text}
          </p>
        </div>
      </PatientScreen>
    );
  } else if (run.phase === "play" && step.id === "memoryLearn") {
    body = (
      <div data-step={step.id} className="contents">
        <memory.Learn
          item={item}
          frame={frame}
          onDone={stepDone}
          debug={run.memoryDebug === "show" ? { phase: "show", index: 0 } : run.memoryDebug === "tap" ? { phase: "tap" } : undefined}
        />
      </div>
    );
  } else if (run.phase === "play" && step.id === "memoryRecall") {
    body = (
      <div data-step={step.id} className="contents">
        <memory.Recall item={item} frame={frame} seed={session?.id ?? "debug"} onDone={stepDone} debugSelected={run.memoryDebug === "recall3" ? 3 : undefined} />
      </div>
    );
  } else if (run.phase === "play") {
    // Placeholder for games not built yet (tasks A7 to A11): the game picture and a Done button.
    const done = tr("common.done");
    body = (
      <PatientScreen
        screenKey={`play-${step.id}`}
        instruction={step.introKey}
        speakOnArrival={false}
        {...screenBase}
        action={
          <Button size="xl" icon={Check} lang={done.lang} onPress={() => stepDone(null)}>
            {done.text}
          </Button>
        }
      >
        <div data-screen="play-placeholder" data-step={step.id} data-placeholder className="flex flex-1 items-center justify-center">
          <GamePicture picture={pack.gamePictures[step.game]} />
        </div>
      </PatientScreen>
    );
  } else {
    const next = tr("common.next");
    body = (
      <PatientScreen
        screenKey={`outro-${step.id}`}
        instruction={step.flower ? "common.verygood" : "common.thanks"}
        {...screenBase}
        action={
          <Button size="xl" icon={ArrowRight} iconSide="right" lang={next.lang} onPress={nextStep}>
            {next.text}
          </Button>
        }
      >
        <div data-screen="outro" data-step={step.id} className="flex flex-1 items-center justify-center">
          <FlowerRow count={flowersThrough(run.stepIndex)} size={96} />
        </div>
      </PatientScreen>
    );
  }

  return (
    <>
      <div style={{ display: covered ? "none" : "contents" }}>{body}</div>
      {run.overlay && (
        <RestScreen reason={run.overlay} onContinue={() => go({ overlay: null })} onStop={() => navigate("/p")} />
      )}
    </>
  );
}
