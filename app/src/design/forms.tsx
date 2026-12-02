import { TriangleAlert, Volume2 } from "lucide-react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";
import { useSpeak, useT } from "@/i18n";
import { Button } from "./Button";

// Form parts for the family area (04_ELDERLY_UI_GUIDELINES section 12): 18px text, 56px fields,
// dropdowns over typing, the numeric keypad for numbers. Never used in the patient area (rule N4).

const FIELD = "h-14 w-full rounded-medium border-2 border-ink bg-card px-4 text-[18px] text-ink focus:outline focus:outline-[3px] focus:outline-info";

export function Field({ label, error, children, id }: { label: ReactNode; error?: ReactNode; id: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1" data-field={id}>
      <label htmlFor={id} className="text-[18px] font-bold text-ink">
        {label}
      </label>
      {children}
      {error && (
        <p className="flex items-center gap-2 text-[18px] font-bold text-ink" role="alert" data-error={id}>
          <TriangleAlert size={22} strokeWidth={2.5} className="shrink-0 text-warn" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${FIELD} ${props.className ?? ""}`} />;
}

export function Select({ options, placeholder, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string; lang?: string }[]; placeholder?: string }) {
  return (
    <select {...props} className={`${FIELD} ${props.className ?? ""}`}>
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => (
        <option key={o.value} value={o.value} lang={o.lang}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

/** A 56px "Listen" button that reads a pack string aloud (family area: a Speak button on every explanation). */
export function SpeakSmall({ textKey, vars, text }: { textKey?: string; vars?: Record<string, string>; text?: { text: string; lang: "as" | "en"; key: string } }) {
  const { tr } = useT();
  const { say, sayText } = useSpeak();
  const label = tr("common.listen");
  return (
    <Button size="lg" variant="secondary" icon={Volume2} lang={label.lang} onPress={() => (text ? sayText(text.key, text.text, text.lang) : textKey && say(textKey, vars))}>
      {label.text}
    </Button>
  );
}
