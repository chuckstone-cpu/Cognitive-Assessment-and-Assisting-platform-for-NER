import { useEffect, type ReactNode } from "react";
import { useSpeak, useT } from "@/i18n";
import { PatientShell, type DotState } from "./patient";

interface PatientScreenProps {
  /** Changes whenever the screen changes: re-arms the 500ms input guard and the idle timers. */
  screenKey: string;
  /** Pack string key of the instruction (max two lines, rule X2). */
  instruction?: string;
  vars?: Record<string, string>;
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
  children?: ReactNode;
}

/**
 * A patient screen: PatientShell plus the pack instruction, spoken on arrival, replayed by the Speak button
 * and once more after 20 seconds without a touch.
 */
export function PatientScreen(props: PatientScreenProps) {
  const { t, tr, lang } = useT();
  const { say, speaking, stop } = useSpeak();
  const { instruction, vars } = props;
  const speakIt = () => {
    if (instruction) say(instruction, vars);
  };

  useEffect(() => {
    if (props.speakOnArrival !== false && props.active !== false) speakIt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.screenKey, instruction, lang]);
  useEffect(() => stop, [stop]);

  return (
    <PatientShell
      screenKey={props.screenKey}
      instruction={instruction && props.showInstruction !== false ? tr(instruction, vars) : undefined}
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
    >
      {props.children}
    </PatientShell>
  );
}
