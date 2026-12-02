import { Check, FlaskConical, Info, SlidersHorizontal, TriangleAlert, WifiOff, type LucideIcon } from "lucide-react";
import type { HTMLAttributes, ReactNode } from "react";
import { useT } from "@/i18n";

/** White card. Extra attributes (data-*, aria-*) are passed through to the element. */
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & Omit<HTMLAttributes<HTMLDivElement>, "className" | "children">) {
  return (
    <div {...rest} className={`rounded-large border border-line bg-card p-6 shadow-card ${className ?? ""}`}>
      {children}
    </div>
  );
}

export type ChipVariant = "simulated" | "uncalibrated" | "offline" | "positive" | "warn" | "info";

// Every chip has an icon as well as a colour, so the state is never shown by colour alone (rule C3).
const CHIP: Record<ChipVariant, { cls: string; icon: LucideIcon; text?: string }> = {
  simulated: { cls: "bg-card border-ink-soft text-ink-soft", icon: FlaskConical, text: "SIMULATED" },
  uncalibrated: { cls: "bg-card border-ink-soft text-ink-soft", icon: SlidersHorizontal, text: "UNCALIBRATED" },
  offline: { cls: "bg-card border-ink text-ink", icon: WifiOff, text: "OFFLINE" },
  positive: { cls: "bg-positive-soft border-positive text-ink", icon: Check },
  warn: { cls: "bg-warn-soft border-warn text-ink", icon: TriangleAlert },
  info: { cls: "bg-info-soft border-info text-ink", icon: Info },
};

export function Chip({ variant, title, size = "sm", children }: { variant: ChipVariant; title?: string; size?: "sm" | "lg"; children?: ReactNode }) {
  const { cls, icon: Icon, text } = CHIP[variant];
  return (
    <span
      title={title}
      data-chip={variant}
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-bold leading-tight ${size === "lg" ? "text-[18px]" : "text-[13px]"} ${cls}`}
    >
      <Icon size={14} strokeWidth={2.5} aria-hidden />
      {children ?? text}
    </span>
  );
}

/** Label, big value, small delta. For the guardian, ASHA and clinic areas only. */
export function Stat({ label, value, delta }: { label: ReactNode; value: ReactNode; delta?: ReactNode }) {
  return (
    <div>
      <div className="r-small text-ink-soft">{label}</div>
      <div className="text-[36px] font-bold leading-tight text-ink">{value}</div>
      {delta && <div className="r-small text-ink-soft">{delta}</div>}
    </div>
  );
}

export function EmptyState(props: { picture?: ReactNode; title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 p-6 text-center">
      {props.picture && <div className="w-40">{props.picture}</div>}
      <div className="r-big text-ink">{props.title}</div>
      {props.body && <div className="r-body max-w-md text-ink-soft">{props.body}</div>}
      {props.action}
    </div>
  );
}

/** "Step n of total", a title, and one bar per step. The current step is shown by position, width and colour. */
export function StepHeader({ step, total, title }: { step: number; total: number; title: ReactNode }) {
  const { tr } = useT();
  const label = tr("ui.step", { n: String(step), total: String(total) });
  return (
    <div>
      <div lang={label.lang} className="text-[18px] font-bold text-ink">
        {label.text}
      </div>
      <h1 className="r-title text-ink">{title}</h1>
      <div className="mt-2 flex gap-2" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-2 rounded-full ${i + 1 === step ? "w-16 bg-primary" : i + 1 < step ? "w-8 bg-positive" : "w-8 border border-ink-soft bg-card"}`}
          />
        ))}
      </div>
    </div>
  );
}
