import { ArrowRight, Play, PersonStanding } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, FlowerRow, IconTile, PackImage, PatientScreen, iconByName, usePatientPrefs } from "@/design";
import {
  createSessionBundle,
  demoNow,
  finishSession,
  loadEngineState,
  makeRng,
  saveAbility,
  saveAcoustic,
  saveStep,
  useConsent,
  voiceAllowed,
  cameraAllowed,
  startLiveSession,
  timeKey,
  useCurrentPatient,
  useDemoStore,
  type EngineState,
  type SessionRow,
} from "@/data";
import type { AcousticFeatures } from "@/engine/acoustic";
import { updateDomain } from "@/engine/irt";
import {
  body as bodyGame,
  buildBank,
  dotStates,
  drawing,
  flowersThrough,
  judgment,
  language,
  memory,
  memoryForPlan,
  patternForPlan,
  planSession,
  praxis,
  scenarioForPlan,
  STEPS,
  type GameResult,
  type Phase,
  type SessionPlan,
  type StepFrame,
} from "@/games";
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
  /** Debug: open another game at a sub-state (judgment-prompt, drum-demo, drawing-half, ...). */
  gameDebug?: string;
}

/**
 * ?state= opens any point directly, for the audit and the screenshot script. Debug sessions are not saved.
 *   intro-<step>, play-<step>, outro-<step>  (step ids from games/steps.ts)
 *   learn-show, learn-all, recall, recall-3, leave, rest
 *   body-helper, body-figure, judgment, judgment-prompt, drum-demo, drum-play, drawing, drawing-half, drawing-cube,
 *   drawing-pending, language-cue, language-listening
 *   &order=random shuffles judgment options in a debug view, as in a real session.
 *   &set=S3 picks the memory set, &scenario=J3 the judgment scenario, &pattern=house the drawing pattern.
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
    "body-helper": { stepIndex: index("body"), phase: "play", overlay: null, gameDebug: "body-helper" },
    "body-figure": { stepIndex: index("body"), phase: "play", overlay: null, gameDebug: "body-figure" },
    "language-cue": { stepIndex: index("language"), phase: "play", overlay: null, gameDebug: "language-cue" },
    "language-listening": { stepIndex: index("language"), phase: "play", overlay: null, gameDebug: "language-listening" },
    judgment: { stepIndex: index("judgment"), phase: "play", overlay: null, gameDebug: "judgment" },
    "judgment-prompt": { stepIndex: index("judgment"), phase: "play", overlay: null, gameDebug: "judgment-prompt" },
    "drum-demo": { stepIndex: index("praxis"), phase: "play", overlay: null, gameDebug: "drum-demo" },
    "drum-play": { stepIndex: index("praxis"), phase: "play", overlay: null, gameDebug: "drum-play" },
    drawing: { stepIndex: index("drawing"), phase: "play", overlay: null, gameDebug: "drawing" },
    "drawing-half": { stepIndex: index("drawing"), phase: "play", overlay: null, gameDebug: "drawing-half" },
    "drawing-cube": { stepIndex: index("drawing"), phase: "play", overlay: null, gameDebug: "drawing-cube" },
    "drawing-pending": { stepIndex: index("drawing"), phase: "play", overlay: null, gameDebug: "drawing-pending" },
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
  const prefs = usePatientPrefs();
  const consent = useConsent(patientId);
  // The engines check the latest consent entry before using the microphone (section 10.3); S7 switches it off too.
  const micSwitch = useDemoStore((s) => s.engines.mic);
  const voiceConsent = voiceAllowed(consent.latest) && !prefs.noCameraMic && micSwitch;
  const cameraSwitch = useDemoStore((s) => s.engines.camera);
  const cameraConsent = cameraAllowed(consent.latest) && !prefs.noCameraMic && cameraSwitch;

  const [run, setRun] = useState<RunState>(debug ?? { stepIndex: 0, phase: "intro", overlay: null });
  const [session, setSession] = useState<SessionRow | null>(null);
  /** The adaptive engine's state before this session and today's item for each game (task B1). */
  const [engine, setEngine] = useState<{ state: EngineState; plan: SessionPlan } | null>(null);
  const stepStartedAt = useRef<string>(timeKey(demoNow()));
  const startedAtMs = useRef(Date.now());
  const restOffered = useRef(false);
  const creating = useRef(false);

  // Start a real session (saved as it goes) unless this is a debug view.
  useEffect(() => {
    if (debug || patient === undefined || creating.current) return;
    creating.current = true;
    if (!patient) return;
    void (async () => {
      const row = await startLiveSession(patientId);
      const state = await loadEngineState(patientId, row.id);
      const bank = buildBank({ memorySets: pack.memorySets, scenarios: pack.judgmentScenarios, today: row.date });
      const thetas = Object.fromEntries(Object.entries(state.estimates).map(([d, e]) => [d, e.theta]));
      setEngine({ state, plan: planSession(bank, row.kind, thetas, state.recent) });
      setSession(row);
    })();
  }, [debug, patient, patientId, pack]);

  // Rule M8: keep the screen awake during a session.
  useEffect(() => {
    let lock: { release: () => Promise<void> } | undefined;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request("screen").then((l) => (lock = l)).catch(() => undefined);
    return () => void lock?.release().catch(() => undefined);
  }, []);

  // The memory item: the scored set for a weekly check, a rotating practice set otherwise.
  const item = useMemo(() => {
    if (debug || !engine) return memory.fixedMemoryItem(pack.memorySets, params.get("set"));
    return memoryForPlan(pack.memorySets, engine.plan);
  }, [debug, engine, pack.memorySets, params]);

  // Judgment scenario and drawing pattern: the scored ones for a weekly check, the adaptive choice otherwise.
  const scenario = useMemo(() => {
    if (debug || !engine) return pack.judgmentScenarios.find((x) => x.id === params.get("scenario")) ?? judgment.chooseScenario(pack.judgmentScenarios, "check", makeRng(0));
    return scenarioForPlan(pack.judgmentScenarios, engine.plan);
  }, [debug, engine, pack.judgmentScenarios, params]);
  const pattern = useMemo(() => {
    if (debug || !engine) return drawing.patternById(params.get("pattern"));
    return patternForPlan(engine.plan);
  }, [debug, engine, params]);

  const step = STEPS[run.stepIndex];
  const simulateAnimals = useDemoStore((s) => !!s.engines.simulateAnimals);
  const covered = run.overlay !== null;

  const go = (patch: Partial<RunState>) => setRun((r) => ({ ...r, ...patch }));

  const stepDone = async (result: GameResult | null) => {
    if (import.meta.env.DEV && window.__xoworoni) window.__xoworoni.lastResult = result;
    if (session) {
      const endedAt = timeKey(demoNow());
      const score = result && typeof result.raw.score === "number" ? (result.raw.score as number) : null;
      const item = engine?.plan[step.game];
      // The learning half of the memory game is not scored; the recall half carries the memory domain.
      const scoredStep = !!result && step.id !== "memoryLearn";
      await saveStep(
        session.id,
        { stepId: step.id, gameId: step.game, startedAt: stepStartedAt.current, endedAt, result, helperAssisted: !!result?.helperAssisted, ...(item ? { itemId: item.id } : {}) },
        {
          flower: step.flower,
          ...(result && scoredStep ? { domain: step.game, domainResult: { score, items: 1, correct: result.correct, medianRtMs: result.responseTimeMs } } : {}),
        },
      );
      if (result && scoredStep && engine && item) {
        const previous = engine.state.estimates[step.game];
        const estimate = updateDomain(previous, [{ item, correct: result.correct, responseTimeMs: result.responseTimeMs }], engine.state.baselines[step.game]);
        await saveAbility(session, step.game, estimate, engine.state.estimates);
      }
      const voice = step.game === "language" ? (result?.raw.voice as AcousticFeatures | null | undefined) : null;
      if (voice)
        await saveAcoustic({
          id: `${session.id}-voice`,
          sessionId: session.id,
          patientId: session.patientId,
          date: session.date,
          source: "game",
          features: voice,
        });
    }
    go({ phase: "outro" });
  };

  const nextStep = async () => {
    const last = run.stepIndex === STEPS.length - 1;
    if (last) {
      if (session) {
        await finishSession(session.id);
        // One encrypted bundle for the health centre, only if sharing is allowed (task C3).
        await createSessionBundle(session.id, pack);
      }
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
  } else if (run.phase === "play" && step.id === "body") {
    body = (
      <div data-step={step.id} className="contents">
        <bodyGame.Play frame={frame} onDone={stepDone} debugCommand={run.gameDebug === "body-figure" ? 4 : undefined} cameraConsent={cameraConsent && !debug} />
      </div>
    );
  } else if (run.phase === "play" && step.id === "language") {
    body = (
      <div data-step={step.id} className="contents">
        <language.Play
          cues={pack.languageCues}
          frame={frame}
          onDone={stepDone}
          simulate={simulateAnimals}
          voiceConsent={voiceConsent && !debug}
          debug={run.gameDebug === "language-cue" ? "cue" : run.gameDebug === "language-listening" ? "listening" : undefined}
        />
      </div>
    );
  } else if (run.phase === "play" && step.id === "judgment") {
    body = (
      <div data-step={step.id} className="contents">
        <judgment.Play
          scenario={scenario}
          frame={frame}
          onDone={stepDone}
          orderSeed={debug && params.get("order") !== "random" ? "fixed" : undefined}
          debug={run.gameDebug === "judgment-prompt" ? { prompted: true, selected: [order0(scenario)] } : undefined}
        />
      </div>
    );
  } else if (run.phase === "play" && step.id === "praxis") {
    const picture = pack.gamePictures.praxis;
    body = (
      <div data-step={step.id} className="contents">
        <praxis.Play
          picture={picture.kind === "asset" ? picture.id : pack.donePicture}
          frame={frame}
          onDone={stepDone}
          debug={run.gameDebug === "drum-demo" ? "demo" : run.gameDebug === "drum-play" ? "play" : undefined}
        />
      </div>
    );
  } else if (run.phase === "play" && step.id === "drawing") {
    const picture = pack.gamePictures.drawing;
    const cube = drawing.PATTERNS.find((p) => p.id === "cube")!;
    const debugLines =
      run.gameDebug === "drawing-cube" ? cube.lines : run.gameDebug === "drawing-half" ? cube.lines.slice(0, 6) : undefined;
    body = (
      <div data-step={step.id} className="contents">
        <drawing.Play
          pattern={pattern}
          picture={picture.kind === "asset" ? picture.id : pack.donePicture}
          frame={frame}
          onDone={stepDone}
          debug={debugLines ? { lines: debugLines } : run.gameDebug === "drawing-pending" ? { pending: [0, 1] } : undefined}
        />
      </div>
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

/** For the debug prompt view: the shown position of the scenario's key action, with the fixed debug order. */
function order0(scenario: { options: { kind: string }[] }): number {
  const order = makeRng("judgment:fixed").shuffle(scenario.options.map((_, i) => i));
  return order.findIndex((i) => scenario.options[i].kind === "key");
}
