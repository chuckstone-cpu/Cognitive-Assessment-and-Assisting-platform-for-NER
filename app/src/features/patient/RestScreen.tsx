import { House, Play } from "lucide-react";
import { BigChoice, PackImage, PatientScreen } from "@/design";
import { useT } from "@/i18n";
import { usePack } from "@/pack";

/**
 * The rest screen (rule M4, after 60 seconds without a touch) and the leave screen (rule F5, Home pressed
 * during a game). Same full screen: a calm photo, "take a little rest", and two picture choices.
 * Nothing is lost either way: steps already played are saved, and "continue" returns to the same place.
 */
export function RestScreen({ reason, onContinue, onStop }: { reason: "rest" | "leave"; onContinue: () => void; onStop: () => void }) {
  const pack = usePack();
  const { tr } = useT();
  return (
    <PatientScreen screenKey={`overlay-${reason}`} instruction="common.rest" onHome={onStop}>
      <div data-screen={reason} className="flex items-start justify-center gap-8">
        <div style={{ width: "var(--choice-w)" }} className="p-2">
          <PackImage id={pack.restPicture} size="tile" eager />
        </div>
        <BigChoice icon={Play} label={tr("common.continue")} onPress={onContinue} />
        <BigChoice icon={House} label={tr("p.stopToday")} onPress={onStop} />
      </div>
    </PatientScreen>
  );
}
