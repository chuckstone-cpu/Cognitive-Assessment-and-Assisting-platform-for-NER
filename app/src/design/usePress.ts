import {
  createContext,
  useContext,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

// One touch handler for every control (04_ELDERLY_UI_GUIDELINES rules T4 to T8).
//   T4  a slow press is a tap: the action fires on finger-up, whatever the press length
//   T5  a wobbly press is a tap: the finger may slide; it counts if it ends on the target or within 16px of it
//   T6  repeats are ignored for 600ms, and a new patient screen ignores all input for its first 500ms
//   T7  three or more fingers down at once (a resting palm) cancels them all, except where multiTouch is set
//   T8  pressed look at finger-down; on activation the same low "tock" and a 15ms vibration for every answer

/** True inside PatientShell. Turns on the tock, the vibration, the palm rule and the new-screen guard. */
export const PatientModeContext = createContext(false);

const END_SLOP_PX = 16;
const REPEAT_GUARD_MS = 600;
const SCREEN_GUARD_MS = 500;

let ignoreInputUntil = 0;

/** Called by PatientShell whenever a new screen appears. */
export function armScreenGuard(): void {
  ignoreInputUntil = performance.now() + SCREEN_GUARD_MS;
}

// Fingers currently on the glass, for the palm rule.
const touchesDown = new Set<number>();
let palmDown = false;
if (typeof window !== "undefined") {
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType !== "touch") return;
      if (touchesDown.size === 0) palmDown = false;
      touchesDown.add(e.pointerId);
      if (touchesDown.size >= 3) palmDown = true;
    },
    true,
  );
  const lift = (e: PointerEvent) => touchesDown.delete(e.pointerId);
  window.addEventListener("pointerup", lift, true);
  window.addEventListener("pointercancel", lift, true);
}

let audio: AudioContext | undefined;

/** "I felt your touch": about 400 Hz for 60 ms, plus a short vibration. Never means "correct". */
export function tock(): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const t = audio.currentTime;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = "sine";
    osc.frequency.value = 400;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(gain).connect(audio.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  } catch {
    // No audio device: the pressed look still acknowledges the touch.
  }
  try {
    navigator.vibrate?.(15);
  } catch {
    // Vibration not allowed here.
  }
}

export interface PressOptions {
  /** A disabled patient control still tocks and calls onDisabledPress (rule T10). */
  disabled?: boolean;
  onDisabledPress?: () => void;
  /** Drum pads only: several fingers at once are valid (rule G3). */
  multiTouch?: boolean;
  /** Repeat guard in ms (default 600, rule T6). The helper's +1 counter uses a shorter one so quick counting is not lost. */
  repeatGuardMs?: number;
}

export function usePress(onPress: (() => void) | undefined, options: PressOptions = {}) {
  const patient = useContext(PatientModeContext);
  const [pressed, setPressed] = useState(false);
  const activePointer = useRef<number | null>(null);
  const lastFired = useRef(Number.NEGATIVE_INFINITY);

  const fire = () => {
    const now = performance.now();
    if (now - lastFired.current < (options.repeatGuardMs ?? REPEAT_GUARD_MS)) return;
    lastFired.current = now;
    if (options.disabled) {
      if (!patient) return;
      tock();
      options.onDisabledPress?.();
      return;
    }
    if (patient) tock();
    onPress?.();
  };

  const release = () => {
    activePointer.current = null;
    setPressed(false);
  };

  return {
    pressed,
    /** For keyboard handlers on elements that are not native buttons. */
    activate: fire,
    pressProps: {
      "data-touch": "",
      "data-pressed": pressed,
      onPointerDown: (e: ReactPointerEvent<HTMLElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        if (patient && performance.now() < ignoreInputUntil) return;
        if (activePointer.current !== null) return;
        activePointer.current = e.pointerId;
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Capture is a convenience; the press still works without it.
        }
        setPressed(true);
      },
      onPointerUp: (e: ReactPointerEvent<HTMLElement>) => {
        if (e.pointerId !== activePointer.current) return;
        release();
        if (patient && palmDown && !options.multiTouch) return;
        const r = e.currentTarget.getBoundingClientRect();
        const endedOnTarget =
          e.clientX >= r.left - END_SLOP_PX &&
          e.clientX <= r.right + END_SLOP_PX &&
          e.clientY >= r.top - END_SLOP_PX &&
          e.clientY <= r.bottom + END_SLOP_PX;
        if (endedOnTarget) fire();
      },
      onPointerCancel: (e: ReactPointerEvent<HTMLElement>) => {
        if (e.pointerId === activePointer.current) release();
      },
      // Pointer presses are handled above. A click with detail 0 comes from the keyboard.
      onClick: (e: ReactMouseEvent<HTMLElement>) => {
        if (e.detail === 0) fire();
      },
      onContextMenu: (e: ReactMouseEvent<HTMLElement>) => e.preventDefault(),
    },
  };
}
