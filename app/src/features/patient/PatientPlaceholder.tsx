import { ArrowRight, Images, Play, type LucideIcon } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button, PackImage, PatientShell } from "@/design";
import { useSpeak, useT } from "@/i18n";

// Task A3 placeholders for the patient area. Each is a real PatientShell screen (so the audit covers it),
// with one pack picture and the action that leads on. Tasks A5 and A12 replace them.

interface ActionSpec {
  key: string;
  icon: LucideIcon;
  to: string;
}

interface PatientPlaceholderSpec {
  instruction: string;
  picture: string;
  home: string;
  progress?: { done: number; current: number | null };
  action?: ActionSpec;
  /** A second large button in the content area (the album button on the home screen). */
  extra?: ActionSpec;
}

const SPECS: Record<string, PatientPlaceholderSpec> = {
  home: {
    instruction: "p.start",
    picture: "tea_cup",
    home: "/",
    action: { key: "common.ready", icon: Play, to: "/p/session" },
    extra: { key: "p.album", icon: Images, to: "/p/album" },
  },
  session: {
    instruction: "g1.title",
    picture: "market",
    home: "/p",
    progress: { done: 0, current: 0 },
    action: { key: "common.next", icon: ArrowRight, to: "/p/done" },
  },
  done: {
    instruction: "p.finished.title",
    picture: "bihu_dance",
    home: "/p",
    progress: { done: 6, current: null },
    action: { key: "p.album", icon: Images, to: "/p/album" },
  },
  album: {
    instruction: "p.album",
    picture: "village_house",
    home: "/p",
  },
};

export function PatientPlaceholder({ screen }: { screen: keyof typeof SPECS }) {
  const spec = SPECS[screen];
  const navigate = useNavigate();
  const { t, tr, lang } = useT();
  const { say, stop, speaking } = useSpeak();

  // Rule A1: each screen speaks its instruction once on arrival.
  useEffect(() => {
    say(spec.instruction);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.instruction, lang]);

  const button = (a: ActionSpec, variant: "primary" | "secondary") => {
    const label = tr(a.key);
    return (
      <Button
        variant={variant}
        size="xl"
        icon={a.icon}
        iconSide={a.icon === ArrowRight ? "right" : "left"}
        lang={label.lang}
        onPress={() => {
          stop();
          navigate(a.to);
        }}
      >
        {label.text}
      </Button>
    );
  };

  return (
    <PatientShell
      screenKey={screen}
      instruction={tr(spec.instruction)}
      onSpeak={() => say(spec.instruction)}
      speaking={speaking}
      speakLabel={t("common.listen")}
      onHome={() => {
        stop();
        navigate(spec.home);
      }}
      homeLabel={t("common.home")}
      progress={spec.progress}
      action={spec.action && button(spec.action, "primary")}
    >
      <div className="flex items-center justify-center gap-12">
        <div style={{ width: "var(--choice-w)" }}>
          <PackImage id={spec.picture} size="tile" showLabel eager />
        </div>
        {spec.extra && button(spec.extra, "secondary")}
      </div>
    </PatientShell>
  );
}
