import { Check, House, Users, Volume2, type LucideIcon } from "lucide-react";
import { useLayoutEffect, type KeyboardEvent, type ReactNode } from "react";
import { useLang, type Translated } from "@/i18n";
import { usePack } from "@/pack";
import { GamosaBorder } from "./brand";
import { PackImage } from "./PackImage";
import { armScreenGuard, PatientModeContext, usePress } from "./usePress";

// Patient-area controls. Sizes and positions follow 04_ELDERLY_UI_GUIDELINES (rules L3, T1, T2, H1, H2).

function RoundButton(props: { icon: LucideIcon; label: string; onPress?: () => void; speaking?: boolean; name: string }) {
  const { pressProps } = usePress(props.onPress);
  const Icon = props.icon;
  return (
    <button
      type="button"
      aria-label={props.label}
      data-round={props.name}
      {...pressProps}
      className={`press flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-[3px] border-ink bg-card text-ink ${props.speaking ? "speaking" : ""}`}
    >
      <Icon size={52} strokeWidth={2.5} aria-hidden />
    </button>
  );
}

/** Round 96px speaker. Replays the current instruction; pulses gently while speaking. Always top-left. */
export function SpeakButton({ onPress, speaking, label }: { onPress?: () => void; speaking?: boolean; label: string }) {
  return <RoundButton icon={Volume2} name="speak" label={label} onPress={onPress} speaking={speaking} />;
}

/** Round 96px house. Always top-right. */
export function HomeButton({ onPress, label }: { onPress?: () => void; label: string }) {
  return <RoundButton icon={House} name="home" label={label} onPress={onPress} />;
}

/**
 * One dot per game, no numbers (rule N3).
 * Done: filled green with a tick. Current: larger, red ring with a centre dot. Upcoming: hollow.
 */
export function ProgressDots({ total = 6, done, current }: { total?: number; done: number; current?: number | null }) {
  return (
    <div className="flex items-center gap-4" data-progress-dots aria-hidden>
      {Array.from({ length: total }, (_, i) => {
        if (i < done) {
          return (
            <span key={i} data-dot="done" className="flex h-8 w-8 items-center justify-center rounded-full bg-positive text-primary-ink">
              <Check size={20} strokeWidth={3.5} />
            </span>
          );
        }
        if (i === current) {
          return (
            <span key={i} data-dot="current" className="flex h-11 w-11 items-center justify-center rounded-full border-[5px] border-primary bg-card">
              <span className="h-3.5 w-3.5 rounded-full bg-primary" />
            </span>
          );
        }
        return <span key={i} data-dot="upcoming" className="h-8 w-8 rounded-full border-[3px] border-ink bg-card" />;
      })}
    </div>
  );
}

interface BigChoiceProps {
  /** A pack photograph. Its label comes from the manifest. */
  assetId?: string;
  /** For actions and for things with no photograph: an icon with a label. */
  icon?: LucideIcon;
  label?: Translated;
  selected?: boolean;
  onPress?: () => void;
}

/**
 * A selectable answer tile. The whole tile is the target, picture and label together.
 * Selected is shown three ways: thick red border, a tick badge and slight enlargement (rule C3).
 * Width comes from --choice-w: 270px, or 190px on short screens such as 1024x600.
 */
export function BigChoice({ assetId, icon: Icon, label, selected, onPress }: BigChoiceProps) {
  const pack = usePack();
  const lang = useLang();
  const { pressProps, activate } = usePress(onPress);
  const asset = assetId ? pack.assets[assetId] : undefined;
  const shown: Translated | undefined =
    label ?? (asset ? (lang === "as" ? { text: asset.label_as, lang: "as" } : { text: asset.label_en, lang: "en" }) : undefined);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      activate();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-pressed={!!selected}
      data-choice
      data-selected={!!selected}
      {...pressProps}
      onKeyDown={onKeyDown}
      style={{ width: "var(--choice-w)" }}
      className={`press relative flex shrink-0 flex-col items-center rounded-large border-[3px] bg-card p-2 ${selected ? "border-primary shadow-[0_0_0_3px_var(--c-primary)]" : "border-ink"}`}
    >
      {assetId ? (
        <PackImage id={assetId} size="tile" eager />
      ) : (
        Icon && (
          <div className="flex aspect-square w-full items-center justify-center rounded-medium bg-accent-soft">
            <Icon size={96} strokeWidth={2.5} className="text-ink" aria-hidden />
          </div>
        )
      )}
      {shown && (
        <span lang={shown.lang} className="p-label mt-1 text-center text-ink">
          {shown.text}
        </span>
      )}
      {selected && (
        <span
          data-tick
          className="absolute -right-3 -top-3 flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-card bg-primary text-primary-ink"
        >
          <Check size={30} strokeWidth={3.5} aria-hidden />
        </span>
      )}
    </div>
  );
}

/** One 64px button inside the helper strip, for the family member. */
export function HelperButton({ icon: Icon, label, onPress }: { icon?: LucideIcon; label: Translated; onPress?: () => void }) {
  const { pressProps } = usePress(onPress);
  return (
    <button
      type="button"
      {...pressProps}
      className="press inline-flex min-h-[64px] min-w-[64px] items-center justify-center gap-2 rounded-medium border-2 border-ink bg-card px-4 text-[18px] font-semibold text-ink"
    >
      {Icon && <Icon size={24} strokeWidth={2.5} aria-hidden />}
      <span lang={label.lang}>{label.text}</span>
    </button>
  );
}

/** Small outlined group at bottom-left for the family member (rules H1 to H5). Absent when empty. */
export function HelperStrip({ children }: { children: ReactNode }) {
  return (
    <div data-helper-strip className="flex items-center gap-6 rounded-large border-2 border-dashed border-ink p-2 pl-3">
      <Users size={28} strokeWidth={2.5} className="shrink-0 text-ink" aria-hidden />
      {children}
    </div>
  );
}

interface PatientShellProps {
  /** Change this when the screen changes: the first 500ms of a new screen ignore all input (rule T6). */
  screenKey?: string;
  instruction?: Translated;
  onSpeak?: () => void;
  speaking?: boolean;
  speakLabel: string;
  onHome?: () => void;
  homeLabel: string;
  progress?: { done: number; current?: number | null; total?: number };
  /** Contents of the helper strip. Leave out when the screen has no helper action. */
  helper?: ReactNode;
  /** The main action button. Always bottom-right (bottom-left in left-handed mode, rule L6). */
  action?: ReactNode;
  leftHanded?: boolean;
  children?: ReactNode;
}

/**
 * Page frame for every patient screen. Zones are fixed (rule L3):
 * gamosa border 28px, top bar 112px (Speak, dots, Home), content, bottom bar 128px (helper strip, main action).
 * Nothing scrolls. Browser gestures are blocked (rule T11).
 */
export function PatientShell(props: PatientShellProps) {
  useLayoutEffect(() => {
    armScreenGuard();
  }, [props.screenKey]);

  return (
    <PatientModeContext.Provider value={true}>
      <div
        data-patient-shell
        className="patient-area fixed inset-0 flex flex-col overflow-hidden bg-surface text-ink"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
      >
        <GamosaBorder position="top" />
        <header className="flex h-[112px] shrink-0 items-center justify-between px-8">
          <SpeakButton onPress={props.onSpeak} speaking={props.speaking} label={props.speakLabel} />
          {props.progress ? <ProgressDots {...props.progress} /> : <span />}
          {props.onHome ? <HomeButton onPress={props.onHome} label={props.homeLabel} /> : <span className="w-24" />}
        </header>
        <main className="flex min-h-0 flex-1 flex-col items-center gap-4 px-8 pb-6">
          {props.instruction && (
            <p data-instruction lang={props.instruction.lang} className="p-instruction max-w-[1100px] text-center text-ink">
              {props.instruction.text}
            </p>
          )}
          {props.children}
        </main>
        <footer className={`flex h-[128px] shrink-0 items-start justify-between px-8 ${props.leftHanded ? "flex-row-reverse" : ""}`}>
          <div className="flex h-24 items-end">{props.helper && <HelperStrip>{props.helper}</HelperStrip>}</div>
          <div className="flex h-24 items-end">{props.action}</div>
        </footer>
      </div>
    </PatientModeContext.Provider>
  );
}
