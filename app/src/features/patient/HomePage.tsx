import { ArrowRight, Check, Hand, Images, Phone, Play, Pointer, Smartphone, Volume2 } from "lucide-react";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BigChoice, Button, HelperButton, IconTile, PackImage, PatientScreen, usePatientPrefs } from "@/design";
import { db, markTaught, useCurrentPatient, useDemoClock, useLive, type GuardianRow } from "@/data";
import { useLang, useSpeak, useT } from "@/i18n";
import { usePack } from "@/pack";

type Screen = "teach1" | "teach2" | "teach3" | "home" | "family";

const DEBUG_STATES = ["teach1", "teach2", "teach3", "home", "done-today", "family"];

/** A big pointing hand, the "picture of a hand touching the thing" for the teaching screens (rule N5). */
function PointingHand({ rotate, target }: { rotate: number; target?: "speaker" }) {
  return (
    <div className="flex h-[200px] w-[200px] items-center justify-center rounded-large bg-accent-soft text-ink" aria-hidden data-pointing-hand>
      {target === "speaker" ? (
        <span className="relative">
          <Volume2 size={84} strokeWidth={2.5} />
          <Pointer size={84} strokeWidth={2.5} className="absolute left-12 top-12" style={{ transform: `rotate(${rotate}deg)` }} />
        </span>
      ) : (
        <Pointer size={130} strokeWidth={2.5} style={{ transform: `rotate(${rotate}deg)` }} />
      )}
    </div>
  );
}

/** First-run teaching (rule N5): three screens, each waits until the person really does the thing. */
function Teaching({ step, setStep, onFinished, onHome }: { step: 1 | 2 | 3; setStep: (s: 1 | 2 | 3) => void; onFinished: () => void; onHome: () => void }) {
  const pack = usePack();
  const { tr } = useT();
  const next = tr("common.next");
  if (step === 1) {
    return (
      <PatientScreen screenKey="teach1" instruction="teach.speaker" onHome={onHome} onSpeakPress={() => setStep(2)}>
        <div data-screen="teach1" className="flex flex-1 items-center justify-center">
          <PointingHand rotate={-45} target="speaker" />
        </div>
      </PatientScreen>
    );
  }
  if (step === 2) {
    return (
      <PatientScreen screenKey="teach2" instruction="teach.picture" onHome={onHome}>
        <div data-screen="teach2" className="flex items-center justify-center gap-12">
          <BigChoice assetId={pack.homePictures.morning} onPress={() => setStep(3)} />
          <PointingHand rotate={-90} />
        </div>
      </PatientScreen>
    );
  }
  return (
    <PatientScreen
      screenKey="teach3"
      instruction="teach.button"
      onHome={onHome}
      action={
        <Button size="xl" icon={ArrowRight} iconSide="right" lang={next.lang} onPress={onFinished}>
          {next.text}
        </Button>
      }
    >
      <div data-screen="teach3" className="flex flex-1 items-center justify-center">
        <PointingHand rotate={135} />
      </div>
    </PatientScreen>
  );
}

/** "Call family": a full screen with the family member's name and a big phone picture. No real call is made. */
function FamilyScreen({ guardian, onHome }: { guardian: GuardianRow | null | undefined; onHome: () => void }) {
  return (
    <PatientScreen screenKey="family" instruction="p.family" onHome={onHome}>
      <div data-screen="family" className="flex flex-1 items-center justify-center gap-12">
        <div style={{ width: "var(--choice-w)" }}>
          <IconTile icon={Smartphone} />
        </div>
        {guardian && <p className="p-title text-ink">{guardian.name}</p>}
      </div>
    </PatientScreen>
  );
}

/** Patient home (01_BUILD_SPEC section 7.2, rule N1): greeting, part of day, one picture, Start, album, family. */
export function HomePage() {
  const pack = usePack();
  const lang = useLang();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const debug = DEBUG_STATES.includes(params.get("state") ?? "") ? params.get("state")! : null;
  const { patientId, patient, guardian } = useCurrentPatient();
  const clock = useDemoClock();
  const { tr } = useT();
  const { say } = useSpeak();
  const prefs = usePatientPrefs();
  const doneToday = useLive(
    async () => (await db.sessions.where("[patientId+date]").equals([patientId, clock.today]).filter((s) => s.complete).count()) > 0,
    [patientId, clock.today],
  );

  const initial: Screen = debug && debug !== "done-today" ? (debug as Screen) : "home";
  const [screen, setScreen] = useState<Screen>(initial);
  // Set when the teaching finishes here, so the home screen shows at once (before the database answer comes back).
  const [justTaught, setJustTaught] = useState(false);

  if (patient === undefined || doneToday === undefined) return <div className="fixed inset-0 bg-surface" />;

  const teach = !debug && !justTaught && patient && !patient.taught;
  if (teach || screen.startsWith("teach")) {
    const step = (teach && !screen.startsWith("teach") ? 1 : Number(screen.slice(5))) as 1 | 2 | 3;
    return (
      <Teaching
        step={step}
        setStep={(s) => setScreen(`teach${s}` as Screen)}
        onHome={() => navigate("/")}
        onFinished={async () => {
          setJustTaught(true);
          setScreen("home");
          if (patient) await markTaught(patient.id);
        }}
      />
    );
  }

  if (screen === "family") return <FamilyScreen guardian={guardian} onHome={() => setScreen("home")} />;

  const done = debug === "done-today" || doneToday;
  const name = patient ? patient.firstName[lang] : "";
  const greeting = tr("p.greeting", { name });
  const dayPart = tr(`p.partOfDay.${clock.part}`);
  const album = tr("p.album");
  const family = tr("p.family");
  const start = tr(done ? "p.done.today" : "p.start");
  const pictureSide = prefs.largerText ? "min(34vw, calc(100vh - 420px))" : "min(40vw, calc(100vh - 360px))";

  return (
    <PatientScreen
      screenKey={`home-${done ? "done" : "open"}`}
      instruction="p.greeting"
      vars={{ name }}
      showInstruction={false}
      onHome={() => navigate("/")}
      helper={<HelperButton icon={Hand} label={tr("teach.again")} onPress={() => setScreen("teach1")} />}
      action={
        <Button
          size="xl"
          icon={done ? Check : Play}
          lang={start.lang}
          disabled={done}
          onDisabledPress={() => say("p.done.today")}
          onPress={() => navigate("/p/session")}
        >
          {start.text}
        </Button>
      }
    >
      <div data-screen="home" data-done-today={done} className="flex w-full max-w-[1216px] flex-1 items-center gap-8">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <p lang={greeting.lang} className="p-title text-ink" data-greeting>
            {greeting.text}
          </p>
          <p lang={dayPart.lang} className="p-instruction text-ink">
            {dayPart.text}
          </p>
          <div className="mt-2 flex flex-wrap gap-6">
            <Button size="xl" variant={done ? "primary" : "secondary"} icon={Images} lang={album.lang} onPress={() => navigate("/p/album")}>
              {album.text}
            </Button>
            <Button size="xl" variant="secondary" icon={Phone} lang={family.lang} onPress={() => setScreen("family")}>
              {family.text}
            </Button>
          </div>
        </div>
        <div className="shrink-0" style={{ width: pictureSide }} data-home-picture={pack.homePictures[clock.part]}>
          <PackImage id={pack.homePictures[clock.part]} size="tile" showLabel eager />
        </div>
      </div>
    </PatientScreen>
  );
}
