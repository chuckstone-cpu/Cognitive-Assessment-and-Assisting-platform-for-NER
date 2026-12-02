import { Check, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BigChoice, Button, HelperButton, PatientShell, usePatientPrefs } from "@/design";
import { useT } from "@/i18n";

// A stand-in patient screen for the elderly-UI audit until real patient screens exist (task A2):
// one instruction, four choice tiles, helper strip, main action.
//
// ?break=t1 shrinks the main action to 60px. It exists only so the audit can prove that it catches a
// small target (npm run audit:elderly -- --selftest). The normal audit never opens it.

const CHOICES = ["tea_cup", "eggs", "soap", "jaggery"];

export function PatientSamplePage() {
  const { t, tr } = useT();
  const [params] = useSearchParams();
  const broken = params.get("break") === "t1";
  const [selected, setSelected] = useState<string[]>([]);
  const [speaking, setSpeaking] = useState(false);
  const [doneCount, setDoneCount] = useState(0);
  // Like the real screens: two choices to a screen with the guardian's "larger pictures" setting (S2).
  const largerPictures = usePatientPrefs().largerPictures;

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const pulse = () => {
    setSpeaking(true);
    window.setTimeout(() => setSpeaking(false), 1600);
  };
  const done = tr("common.done");

  return (
    <PatientShell
      screenKey="sample"
      instruction={tr("g1.tapEach")}
      onSpeak={pulse}
      speaking={speaking}
      speakLabel={t("common.listen")}
      onHome={() => setSelected([])}
      homeLabel={t("common.home")}
      progress={{ done: 1, current: 1 }}
      helper={<HelperButton icon={RotateCcw} label={tr("common.again")} onPress={pulse} />}
      action={
        <span data-done-count={doneCount}>
          <Button
            variant="primary"
            size="xl"
            icon={Check}
            lang={done.lang}
            onPress={() => setDoneCount((n) => n + 1)}
            className={broken ? "!min-h-[60px]" : ""}
          >
            {done.text}
          </Button>
        </span>
      }
    >
      <div className="flex items-start justify-center gap-8">
        {CHOICES.slice(0, largerPictures ? 2 : 4).map((id) => (
          <BigChoice key={id} assetId={id} selected={selected.includes(id)} onPress={() => toggle(id)} />
        ))}
      </div>
    </PatientShell>
  );
}
