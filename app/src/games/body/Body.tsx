import { Check, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { HelperButton, IconTile, PatientScreen, iconByName } from "@/design";
import { useT } from "@/i18n";
import type { GameResult, StepFrame } from "../types";
import { BodyFigure } from "./BodyFigure";
import { COMMANDS, hitPart, isFinished, MAX_SCORE, type Part } from "./hits";

interface Answer {
  command: string;
  method: "helper" | "figure";
  correct: boolean;
  part?: Part | null;
  tap?: { x: number; y: number };
  rtMs: number;
}

interface BodyProps {
  frame: StepFrame;
  onDone: (result: GameResult) => void;
  /** Debug: open at this command (0 to 7). */
  debugCommand?: number;
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};

/**
 * Game 2, the body game (RUDAS visuospatial orientation, 5 points). Up to eight commands, stopping at five
 * correct. Commands 1 to 4 are about the person's own body; the family member presses "did it" or "did not"
 * in the helper strip (the camera does this from task B5). Commands 5 to 8 are answered by touching the figure,
 * who faces the player, so the figure's left is on the player's right. No answer is marked right or wrong.
 */
export function Body({ frame, onDone, debugCommand }: BodyProps) {
  const { tr } = useT();
  const [index, setIndex] = useState(debugCommand ?? 0);
  const answers = useRef<Answer[]>([]);
  const shownAt = useRef(performance.now());
  useEffect(() => {
    shownAt.current = performance.now();
  }, [index]);

  // The figure may use the empty bottom bar (no helper, no main action): about 440px tall on 1280x800.
  const [figureHeight, setFigureHeight] = useState(() => Math.min(440, window.innerHeight - 255));
  useEffect(() => {
    const on = () => setFigureHeight(Math.min(440, window.innerHeight - 255));
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);

  const command = COMMANDS[index];

  const answer = (a: Omit<Answer, "command" | "rtMs">) => {
    answers.current.push({ ...a, command: command.key, rtMs: Math.round(performance.now() - shownAt.current) });
    const flags = answers.current.map((x) => x.correct);
    if (!isFinished(flags) && index + 1 < COMMANDS.length) {
      setIndex(index + 1);
      return;
    }
    const score = Math.min(MAX_SCORE, flags.filter(Boolean).length);
    onDone({
      correct: score / MAX_SCORE,
      responseTimeMs: median(answers.current.map((x) => x.rtMs)),
      helperAssisted: answers.current.some((x) => x.method === "helper"),
      raw: { commands: answers.current, score, stoppedAfter: answers.current.length },
    });
  };

  if (command.check === "helper") {
    return (
      <PatientScreen
        screenKey={`body-${index}`}
        instruction={command.key}
        onHome={frame.onHome}
        onIdleRest={frame.onIdleRest}
        active={frame.active}
        progress={frame.progress}
        helper={
          <>
            <HelperButton icon={Check} label={tr("body.did")} onPress={() => answer({ method: "helper", correct: true })} />
            <HelperButton icon={X} label={tr("body.didnot")} onPress={() => answer({ method: "helper", correct: false })} />
          </>
        }
      >
        <div data-screen="body-helper" data-command={command.key} className="flex flex-1 items-center justify-center">
          <div style={{ width: "var(--choice-w)" }}>
            <IconTile icon={iconByName(command.icon ?? "PersonStanding")} />
          </div>
        </div>
      </PatientScreen>
    );
  }

  return (
    <PatientScreen
      screenKey={`body-${index}`}
      instruction={command.key}
      onHome={frame.onHome}
      onIdleRest={frame.onIdleRest}
      active={frame.active}
      progress={frame.progress}
      noFooter
    >
      <div data-screen="body-figure" data-command={command.key} className="flex flex-1 items-start justify-center">
        <BodyFigure
          key={index}
          height={figureHeight}
          onTap={(x, y) => {
            const part = hitPart(x, y);
            answer({ method: "figure", correct: part === command.target, part, tap: { x: Math.round(x), y: Math.round(y) } });
          }}
        />
      </div>
    </PatientScreen>
  );
}
