import { useEffect, type ReactNode } from "react";
import { useSpeak, useT, type Translated } from "@/i18n";
import { PatientShell, type DotState } from "./patient";

interface PatientScreenProps {
  /** Changes whenever the screen changes: re-arms the 500ms input guard and the idle timers. */
  screenKey: string;
  /** Pack string key of the instruction (max two lines, rule X2). */
  instruction?: string;
  vars?: Record<string, string>;
  /** An instruction that is not a pack string key (a scenario question). Takes precedence over instruction. */
  instructionText?: Translated;
  /** Names a possible recording for instructionText. */
  speakKey?: string;
  /** Rule A1: the instruction is spoken once on arrival. Off when the screen before already said it. */
  speakOnArrival?: boolean;
  onHome?: () => void;
  progress?: { done?: number; current?: number | null; total?: number; states?: DotState[] };
  helper?: ReactNode;
  action?: ReactNode;
  onIdleRest?: () => void;
  leftHanded?: boolean;
  /** False while a rest or leave screen covers this one. */
  active?: boolean;
  /** Show the instruction line (the home screen speaks its greeting but draws it larger itself). */
  showInstruction?: boolean;
  /** Called after the Speak button speaks (the first teaching screen waits for this touch). */
  onSpeakPress?: () => void;
  /** No bottom bar (see PatientShell). */
  noFooter?: boolean;
  children?: ReactNode;
}

/**
 * A patient screen: PatientShell plus the pack instruction, spoken on arrival, replayed by the Speak button
 * and once more after 20 seconds without a touch.
 */
export function PatientScreen(props: PatientScreenProps) {
  const { t, tr, lang } = useT();
  const { say, sayText, speaking, stop } = useSpeak();
  const { instruction, vars } = props;
  const text = props.instructionText;
  const speakIt = () => {
    if (text) sayText(props.speakKey ?? "instruction", text.text, text.lang);
    else if (instruction) say(instruction, vars);
  };

  useEffect(() => {
    if (props.speakOnArrival !== false && props.active !== false) speakIt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.screenKey, instruction, text?.text, lang]);
  useEffect(() => stop, [stop]);

  return (
    <PatientShell
      screenKey={props.screenKey}
      instruction={props.showInstruction === false ? undefined : text ?? (instruction ? tr(instruction, vars) : undefined)}
      onSpeak={() => {
        speakIt();
        props.onSpeakPress?.();
      }}
      speaking={speaking}
      speakLabel={t("common.listen")}
      onHome={props.onHome}
      homeLabel={t("common.home")}
      progress={props.progress}
      helper={props.helper}
      action={props.action}
      onIdleRest={props.onIdleRest}
      leftHanded={props.leftHanded}
      idleEnabled={props.active !== false}
      onIdleReplay={speakIt}
      noFooter={props.noFooter}
    >
      {props.children}
    </PatientShell>
  );
}
