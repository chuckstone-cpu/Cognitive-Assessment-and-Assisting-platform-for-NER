import { CalendarPlus, Check, Database, Fingerprint, RefreshCw, RotateCcw, Trash2, Volume2 } from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { Button, Card, Chip, GamosaBorder, LangToggle, Toggle } from "@/design";
import {
  clearAll,
  dataFingerprint,
  db,
  forgetClinicKey,
  markTaught,
  seedDatabase,
  summarise,
  tableCounts,
  useDemoClock,
  useDemoStore,
  useLive,
  type TimeOfDay,
} from "@/data";
import { speak, useSpeechStore, useT } from "@/i18n";
import { usePack } from "@/pack";
import { SIMULATED_ROWS } from "./simulated";

// Demo console for the presenter (01_BUILD_SPEC section 7.17). English only.

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="mb-6">
      <h2 className="r-big mb-3">{title}</h2>
      {children}
    </Card>
  );
}

function Choice({ selected, onPress, children, testId }: { selected: boolean; onPress: () => void; children: ReactNode; testId?: string }) {
  return (
    <Button variant={selected ? "primary" : "secondary"} icon={selected ? Check : undefined} onPress={onPress} className="!min-h-[48px]">
      <span data-choice-id={testId}>{children}</span>
    </Button>
  );
}

const TIMES: { id: TimeOfDay; label: string }[] = [
  { id: "real", label: "Real clock" },
  { id: "morning", label: "Morning" },
  { id: "midday", label: "Midday" },
  { id: "evening", label: "Evening" },
];

const VOICE_TEXT: Record<string, string> = {
  recording: "Recorded clip",
  "as-IN": "Browser voice in the pack language (as-IN)",
  "bn-IN": "Browser voice, Bengali (fallback)",
  en: "Browser voice, English",
  none: "No voice found: silent, text only",
};

export function ConsolePage() {
  const pack = usePack();
  const { tr } = useT();
  const demo = useDemoStore();
  const clock = useDemoClock();
  const voice = useSpeechStore((s) => s.voice);
  const [busy, setBusy] = useState<string | null>(null);
  const [fingerprint, setFingerprint] = useState<string | null>(null);

  const counts = useLive(tableCounts, []);
  const patients = useLive(() => db.patients.toArray(), []);
  const summary = useLive(
    async () => {
      const [ps, sessions, abilities, acoustics] = await Promise.all([db.patients.toArray(), db.sessions.toArray(), db.abilities.toArray(), db.acoustics.toArray()]);
      return summarise({ patients: ps, sessions, abilities, acoustics }, clock.today);
    },
    [clock.today],
  );

  const currentId = demo.currentPatientId ?? pack.demo.defaultPatientId;
  const current = patients?.find((p) => p.id === currentId);
  const title = tr("ui.demoConsole");
  const back = tr("ui.backToStart");

  const run = async (label: string, job: () => Promise<void>) => {
    setBusy(label);
    try {
      await job();
    } finally {
      setBusy(null);
    }
  };

  const testVoice = () => {
    const greeting = pack.strings["p.greeting"];
    const name = current?.firstName ?? { as: "", en: "" };
    speak({ packId: pack.id, key: "p.greeting", text: greeting.as.replace("{name}", name.as), lang: "as", recorded: pack.audioClips.includes("p.greeting") });
  };

  const voiceIsPackLanguage = voice?.kind === "recording" || voice?.kind === "as-IN";

  return (
    <div className="min-h-screen bg-surface text-ink" data-console>
      <GamosaBorder />
      <main className="mx-auto max-w-[1120px] px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h1 lang={title.lang} className="r-title">
            {title.text}
          </h1>
          <div className="flex items-center gap-4">
            <Link to="/" lang={back.lang} className="r-body font-bold text-info underline">
              {back.text}
            </Link>
            <LangToggle />
          </div>
        </div>

        <Section title="Data">
          <div className="mb-4 flex flex-wrap gap-3">
            <Button variant="secondary" icon={Trash2} onPress={() => run("reset", async () => {
              await clearAll();
              forgetClinicKey();
              demo.resetDemo();
              setFingerprint(null);
            })}>
              Reset all data
            </Button>
            <Button variant="primary" icon={Database} onPress={() => run("seed", async () => {
              await seedDatabase(pack);
              setFingerprint(await dataFingerprint());
            })}>
              Seed demo data (5 patients, 90 days)
            </Button>
            <Button variant="secondary" icon={Fingerprint} onPress={() => run("fingerprint", async () => setFingerprint(await dataFingerprint()))}>
              Fingerprint the data
            </Button>
            {busy && <span className="r-body self-center text-ink-soft">Working: {busy}</span>}
          </div>
          <table className="r-body w-full max-w-xl border-collapse" data-counts>
            <tbody>
              {counts &&
                Object.entries(counts).map(([name, n]) => (
                  <tr key={name} className="border-b border-line">
                    <td className="py-1 pr-4">{name}</td>
                    <td className="py-1 font-bold" data-count={name}>
                      {n}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="r-body mt-3 text-ink-soft">
            Data fingerprint (SHA-256 of every row): <code className="break-all text-ink" data-fingerprint>{fingerprint ?? "not computed"}</code>
          </p>
        </Section>

        <Section title="Current patient (the patient area opens for this person)">
          <div className="flex flex-wrap gap-3">
            {pack.demo.patients.map((p) => (
              <Choice key={p.id} testId={p.id} selected={p.id === currentId} onPress={() => demo.setCurrentPatient(p.id)}>
                {p.name.en} ({p.story})
              </Choice>
            ))}
          </div>
          {current && (
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <span className="r-body">
                First-run teaching for {current.name.en}: <b data-taught>{current.taught ? "done" : "not yet shown"}</b>
              </span>
              <Button variant="secondary" icon={RotateCcw} onPress={() => run("teach", () => markTaught(current.id, false))}>
                Show the teaching screens again
              </Button>
            </div>
          )}
        </Section>

        <Section title="Clock">
          <p className="r-body mb-3">
            Demo date <b data-demo-date>{clock.today}</b> ({clock.dayOffset === 0 ? "today" : `${clock.dayOffset} day(s) ahead`}), part of day{" "}
            <b data-part-of-day>{clock.part}</b>.
          </p>
          <div className="mb-3 flex flex-wrap gap-3">
            <Button variant="primary" icon={CalendarPlus} onPress={demo.advanceDay}>
              Advance one day
            </Button>
            <Button variant="secondary" icon={RefreshCw} onPress={demo.resetClock}>
              Back to the real date
            </Button>
          </div>
          <div className="flex flex-wrap gap-3">
            {TIMES.map((t) => (
              <Choice key={t.id} testId={`time-${t.id}`} selected={demo.timeOfDay === t.id} onPress={() => demo.setTimeOfDay(t.id)}>
                {t.label}
              </Choice>
            ))}
          </div>
        </Section>

        <Section title="Each patient's story in the numbers">
          <div className="overflow-x-auto">
            <table className="r-body w-full border-collapse" data-summary>
              <thead>
                <tr className="border-b-2 border-ink text-left">
                  <th className="py-1 pr-3">Patient</th>
                  <th className="py-1 pr-3">Story</th>
                  <th className="py-1 pr-3">Sessions</th>
                  <th className="py-1 pr-3">Mean ability, first 14 days</th>
                  <th className="py-1 pr-3">Mean ability, last 30 days</th>
                  <th className="py-1 pr-3">Last jitter (%)</th>
                  <th className="py-1 pr-3">Days since last session</th>
                  <th className="py-1">Last two weekly checks</th>
                </tr>
              </thead>
              <tbody>
                {summary?.map((s) => (
                  <tr key={s.patientId} className="border-b border-line" data-summary-row={s.patientId}>
                    <td className="py-1 pr-3">{s.patientId}</td>
                    <td className="py-1 pr-3">{s.story}</td>
                    <td className="py-1 pr-3">{s.sessions}</td>
                    <td className="py-1 pr-3">{s.first14MeanTheta.toFixed(2)}</td>
                    <td className="py-1 pr-3">{s.last30MeanTheta.toFixed(2)}</td>
                    <td className="py-1 pr-3">{s.lastJitter.join(", ")}</td>
                    <td className="py-1 pr-3">{s.daysSinceLastSession ?? "none"}</td>
                    <td className="py-1">{s.lastTwoCheckScores.map((n) => `${n}/30`).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section title="Network (stored only; the sync screen uses it in task A15)">
          <div className="grid gap-2 md:grid-cols-3">
            <Toggle checked={demo.network.village} onChange={(v) => demo.setNetwork({ village: v })} label="Village signal" description={demo.network.village ? "On" : "None"} />
            <Toggle checked={demo.network.asha4g} onChange={(v) => demo.setNetwork({ asha4g: v })} label="ASHA phone signal" description={demo.network.asha4g ? "4G" : "None"} />
            <Toggle checked={demo.network.phc} onChange={(v) => demo.setNetwork({ phc: v })} label="Health centre" description={demo.network.phc ? "Broadband" : "Offline"} />
          </div>
        </Section>

        <Section title="Voice">
          <div className="flex flex-wrap items-center gap-4">
            <span className="r-body">
              speak() is using: <b data-voice>{voice ? `${VOICE_TEXT[voice.kind]}${voice.name ? ` (${voice.name})` : ""}` : "nothing spoken yet"}</b>
            </span>
            {voice && !voiceIsPackLanguage && <Chip variant="simulated" title="The voice is not in the pack language, or there is no voice." />}
            <Button variant="secondary" icon={Volume2} onPress={testVoice}>
              Test the greeting in the pack language
            </Button>
          </div>
        </Section>

        <Section title="Engines (the camera arrives in task B5)">
          <div className="grid gap-2 md:grid-cols-2">
            <Toggle
              checked={demo.engines.camera}
              onChange={(v) => demo.setEngines({ camera: v })}
              label="Camera"
              description="Body game commands 1 to 4 (task B5)"
            />
            <Toggle
              checked={demo.engines.mic}
              onChange={(v) => demo.setEngines({ mic: v })}
              label="Microphone"
              description="Animal names and the album talk button: voice numbers only, and only with voice consent"
            />
            <Toggle
              checked={!!demo.engines.simulateAnimals}
              onChange={(v) => demo.setEngines({ simulateAnimals: v })}
              label="Animal names: simulate"
              description="The game counts a name every 3 to 6 seconds by itself (for demos without a microphone)"
            />
          </div>
        </Section>

        <Section title="What is simulated">
          <div className="overflow-x-auto">
            <table className="r-body w-full border-collapse">
              <thead>
                <tr className="border-b-2 border-ink text-left">
                  <th className="py-1 pr-3">Feature</th>
                  <th className="py-1 pr-3">Prototype level</th>
                  <th className="py-1">Notes</th>
                </tr>
              </thead>
              <tbody>
                {SIMULATED_ROWS.map((r) => (
                  <tr key={r.feature} className="border-b border-line align-top">
                    <td className="py-1 pr-3">{r.feature}</td>
                    <td className="py-1 pr-3 font-bold">
                      {r.level}
                      {/simulated|mocked/i.test(r.level) && (
                        <span className="ml-2">
                          <Chip variant="simulated" />
                        </span>
                      )}
                    </td>
                    <td className="py-1">{r.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      </main>
    </div>
  );
}
