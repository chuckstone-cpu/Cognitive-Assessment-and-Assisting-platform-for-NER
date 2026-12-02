import { Check, X } from "lucide-react";
import { useEffect, type ReactNode } from "react";
import { useLangStore, useT } from "@/i18n";
import { usePack } from "@/pack";
import { Button } from "./Button";
import { usePress } from "./usePress";

/** Confirmation dialog for the guardian, ASHA and clinic areas. Never used in the patient area (rule L9). */
export function Dialog(props: {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  actions?: ReactNode;
  /** For tables, such as the photo credits. */
  wide?: boolean;
  children: ReactNode;
}) {
  const { tr } = useT();
  const { open, onClose } = props;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  const close = tr("ui.close");
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "color-mix(in srgb, var(--c-ink) 55%, transparent)" }}
    >
      <div role="dialog" aria-modal="true" className={`flex max-h-full w-full flex-col rounded-large border border-line bg-card shadow-card ${props.wide ? "max-w-4xl" : "max-w-xl"}`}>
        <div className="flex items-start justify-between gap-4 p-6 pb-2">
          <h2 className="r-title text-ink">{props.title}</h2>
          <Button variant="secondary" icon={X} onPress={onClose} lang={close.lang}>
            {close.text}
          </Button>
        </div>
        <div className="r-body min-h-0 overflow-y-auto px-6 py-2 text-ink">{props.children}</div>
        {props.actions && <div className="flex flex-wrap justify-end gap-3 p-6 pt-4">{props.actions}</div>}
      </div>
    </div>
  );
}

function TabButton({ label, selected, onPress }: { label: ReactNode; selected: boolean; onPress: () => void }) {
  const { pressProps } = usePress(onPress);
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      {...pressProps}
      className={`press min-h-[48px] border-b-4 px-4 text-[16px] ${selected ? "border-primary font-bold text-ink" : "border-transparent font-normal text-ink-soft"}`}
    >
      {label}
    </button>
  );
}

/** The selected tab is shown by a thick underline and bold text (two cues, rule C3). */
export function Tabs<T extends string>(props: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div role="tablist" className="flex flex-wrap gap-1 border-b border-line">
      {props.tabs.map((tab) => (
        <TabButton key={tab.id} label={tab.label} selected={tab.id === props.value} onPress={() => props.onChange(tab.id)} />
      ))}
    </div>
  );
}

/** On is shown by knob position, a tick in the knob and colour. */
export function Toggle(props: { checked: boolean; onChange: (next: boolean) => void; label: ReactNode; description?: ReactNode; locked?: boolean }) {
  const { checked, locked } = props;
  const { pressProps } = usePress(() => props.onChange(!checked), { disabled: locked });
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={locked || undefined}
      {...pressProps}
      className="press flex min-h-[56px] w-full items-center gap-4 rounded-medium p-2 text-left"
    >
      <span
        className={`relative h-8 w-14 shrink-0 rounded-full border-2 ${locked ? "border-dashed" : ""} ${checked ? "border-positive bg-positive" : "border-ink bg-card"}`}
      >
        <span
          className={`absolute top-0.5 flex h-6 w-6 items-center justify-center rounded-full transition-[left] duration-200 ease-out ${checked ? "left-[26px] bg-card text-positive" : "left-0.5 bg-ink text-card"}`}
        >
          {checked && <Check size={16} strokeWidth={3} aria-hidden />}
        </span>
      </span>
      <span>
        <span className="block text-[18px] font-bold text-ink">{props.label}</span>
        {props.description && <span className="block text-[18px] text-ink">{props.description}</span>}
      </span>
    </button>
  );
}

function LangButton({ label, lang, selected, onPress }: { label: string; lang: string; selected: boolean; onPress: () => void }) {
  const { pressProps } = usePress(onPress);
  return (
    <button
      type="button"
      aria-pressed={selected}
      {...pressProps}
      lang={lang}
      className={`press inline-flex min-h-[56px] items-center gap-1 px-4 text-[18px] ${selected ? "bg-ink font-bold text-card" : "bg-card font-normal text-ink"}`}
    >
      {selected && <Check size={16} strokeWidth={3} aria-hidden />}
      {label}
    </button>
  );
}

/** The persistent language control: the pack language and English. */
export function LangToggle() {
  const pack = usePack();
  const { lang, setLang } = useLangStore();
  return (
    <div className="inline-flex overflow-hidden rounded-medium border-2 border-ink" data-lang-toggle>
      <LangButton label={pack.strings["lang.as"]?.as ?? "as"} lang="as" selected={lang === "as"} onPress={() => setLang("as")} />
      <LangButton label={pack.strings["lang.en"]?.en ?? "English"} lang="en" selected={lang === "en"} onPress={() => setLang("en")} />
    </div>
  );
}
