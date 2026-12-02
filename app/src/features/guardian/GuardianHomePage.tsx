import { ArrowRight, Building2, Check, Eye, Images, ShieldCheck, TriangleAlert, type LucideIcon } from "lucide-react";
import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, GamosaBorder, IconTile, PackImage, PhotoCreditsButton, RoleShell, SpeakSmall, Toggle, iconByName } from "@/design";
import {
  addDays,
  db,
  DEFAULT_PATIENT_SETTINGS,
  savePatientSettings,
  useConsent,
  useCurrentPatient,
  useDemoClock,
  useLive,
  type PatientSettings,
} from "@/data";
import { useLang, useT } from "@/i18n";
import { usePack } from "@/pack";

// Guardian home (01_BUILD_SPEC section 7.7). Plain words, no scores and no charts: the only number is
// "played on N of the last 7 days" (04_ELDERLY_UI_GUIDELINES section 12).

type PlainState = "steady" | "watch" | "referred";

const STATE: Record<PlainState, { key: string; icon: LucideIcon; cls: string }> = {
  steady: { key: "g.state.steady", icon: Check, cls: "bg-positive-soft border-positive" },
  watch: { key: "g.state.watch", icon: Eye, cls: "bg-warn-soft border-warn" },
  referred: { key: "g.state.referred", icon: Building2, cls: "bg-info-soft border-info" },
};

const SETTINGS: { key: keyof PatientSettings; label: string }[] = [
  { key: "largerText", label: "ez.s1" },
  { key: "largerPictures", label: "ez.s2" },
  { key: "highContrast", label: "ez.s3" },
  { key: "slowerSpeech", label: "ez.s4" },
  { key: "louderVibrate", label: "ez.s5" },
  { key: "leftHanded", label: "ez.s6" },
  { key: "noCameraMic", label: "ez.s7" },
];

function Txt({ k, vars }: { k: string; vars?: Record<string, string> }) {
  const { tr } = useT();
  const x = tr(k, vars);
  return <span lang={x.lang}>{x.text}</span>;
}

export function GuardianHomePage() {
  const pack = usePack();
  const lang = useLang();
  const navigate = useNavigate();
  const { tr } = useT();
  const { patientId, patient } = useCurrentPatient();
  const { active: consentGiven } = useConsent(patientId);
  const clock = useDemoClock();

  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(clock.today, i - 6)), [clock.today]);
  const played = useLive(
    async () => {
      const s = await db.sessions.where("patientId").equals(patientId).filter((x) => x.complete && x.date >= days[0] && x.date <= days[6]).toArray();
      return new Set(s.map((x) => x.date));
    },
    [patientId, days[0]],
  );
  const alerts = useLive(() => db.alerts.where("patientId").equals(patientId).filter((a) => a.status === "open").toArray(), [patientId]);
  const read = useLive(async () => new Set((await db.lessonsRead.where("patientId").equals(patientId).toArray()).map((r) => r.lessonId)), [patientId]);
  const photos = useLive(() => db.familyPhotos.where("patientId").equals(patientId).sortBy("addedAt"), [patientId]);
  const thumbs = useMemo(() => (photos ?? []).slice(0, 3).map((p) => ({ id: p.id, url: URL.createObjectURL(p.blob) })), [photos]);
  useEffect(() => () => thumbs.forEach((t) => URL.revokeObjectURL(t.url)), [thumbs]);

  const role = tr("role.guardian");
  const name = patient?.firstName[lang] ?? "";
  const settings = patient?.settings ?? DEFAULT_PATIENT_SETTINGS;

  // The plain state, from the alerts (seeded in Phase A; computed by triage from task B4). An ASHA visit alert
  // (sustained decline or sudden voice change) is "referred"; a clinic-review alert (low score twice) is
  // "watch"; otherwise "steady".
  const open = alerts ?? [];
  const state: PlainState = open.some((a) => a.ashaColour === "amber") ? "referred" : open.some((a) => a.ashaColour === "blue") ? "watch" : "steady";
  const notPlaying = open.some((a) => a.rule === "notPlaying");
  const nextLesson = pack.lessons.find((l) => !read?.has(l.id)) ?? pack.lessons[0];
  const weekday = (d: string) => new Intl.DateTimeFormat(lang === "as" ? "as-IN" : "en-IN", { weekday: "short" }).format(new Date(`${d}T12:00:00`));
  const s = STATE[state];
  const n = played?.size ?? 0;

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>} underHeader={<GamosaBorder />} footerExtra={<PhotoCreditsButton />}>
      <div className="grid gap-6 md:grid-cols-2" data-guardian-home data-state={state}>
        <Card>
          <h2 className="mb-3 text-[22px] font-bold text-ink">
            <Txt k="g.week.title" />
          </h2>
          <div className="mb-4 flex flex-wrap gap-3" aria-hidden>
            {days.map((d) => {
              const done = played?.has(d);
              const today = d === clock.today;
              return (
                <div key={d} className="flex flex-col items-center gap-1" data-day={done ? "done" : today ? "today" : "missed"}>
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full ${
                      done ? "bg-positive text-primary-ink" : today ? "border-[4px] border-primary bg-card" : "border-[3px] border-ink bg-card"
                    }`}
                  >
                    {done && <Check size={24} strokeWidth={3.5} />}
                  </span>
                  <span className="text-[18px] text-ink">{weekday(d)}</span>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-[20px] font-bold text-ink" data-allow-number>
              <Txt k="g.week.played" vars={{ name, n: String(n) }} />
            </p>
            <SpeakSmall textKey="g.week.played" vars={{ name, n: String(n) }} />
          </div>
          {notPlaying && (
            <p className="mt-3 flex items-center gap-2 text-[18px] font-bold text-ink" data-not-playing>
              <TriangleAlert size={24} strokeWidth={2.5} className="text-warn" aria-hidden />
              <Txt k="g.notPlaying" />
            </p>
          )}
        </Card>

        <Card>
          <h2 className="mb-3 text-[22px] font-bold text-ink">
            <Txt k="g.state.title" vars={{ name }} />
          </h2>
          <div className={`flex items-start gap-4 rounded-medium border-2 p-4 ${s.cls}`} data-plain-state={state}>
            <s.icon size={40} strokeWidth={2.5} className="shrink-0 text-ink" aria-hidden />
            <p className="text-[20px] font-bold text-ink">
              <Txt k={s.key} />
            </p>
          </div>
          <div className="mt-3">
            <SpeakSmall textKey={s.key} />
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-[22px] font-bold text-ink">
            <Txt k="g.learn.title" />
          </h2>
          {nextLesson && (
            <div className="flex items-center gap-4">
              <div className="w-28 shrink-0">
                {nextLesson.picture.kind === "asset" ? <PackImage id={nextLesson.picture.id} size="tile" /> : <IconTile icon={iconByName(nextLesson.picture.icon)} />}
              </div>
              <p lang={lang} className="text-[20px] font-bold text-ink">
                {nextLesson.title[lang]}
              </p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button size="lg" icon={ArrowRight} iconSide="right" onPress={() => navigate(`/g/learn/${nextLesson.id}`)} lang={tr("g.lessons.next").lang}>
              {tr("g.lessons.next").text}
            </Button>
            <Button size="lg" variant="secondary" onPress={() => navigate("/g/learn")} lang={tr("g.lessons.all").lang}>
              {tr("g.lessons.all").text}
            </Button>
          </div>
        </Card>

        <Card>
          <h2 className="mb-3 text-[22px] font-bold text-ink">
            <Txt k="g.album.title" />
          </h2>
          {thumbs.length ? (
            <div className="mb-3 flex gap-3" data-album-thumbs>
              {thumbs.map((t) => (
                <img key={t.id} src={t.url} alt="" className="h-24 w-24 rounded-medium border border-line object-cover" />
              ))}
            </div>
          ) : (
            <p className="mb-3 text-[18px] text-ink">
              <Txt k="g.album.none" />
            </p>
          )}
          <Button size="lg" variant="secondary" icon={Images} onPress={() => navigate("/g/album")} lang={tr("g.album.open").lang}>
            {tr("g.album.open").text}
          </Button>
        </Card>

        <Card>
          <h2 className="mb-3 text-[22px] font-bold text-ink">
            <Txt k="consent.title" />
          </h2>
          <p className="mb-3 flex items-center gap-2 text-[18px] text-ink">
            <ShieldCheck size={24} strokeWidth={2.5} aria-hidden />
            <Txt k={consentGiven ? "g.consent.active" : "consent.none"} />
          </p>
          <Button
            size="lg"
            variant="secondary"
            icon={ArrowRight}
            iconSide="right"
            onPress={() => navigate(consentGiven ? "/g/consent" : "/g/onboarding")}
            lang={tr(consentGiven ? "g.consent.manage" : "consent.start").lang}
          >
            {tr(consentGiven ? "g.consent.manage" : "consent.start").text}
          </Button>
        </Card>

        <Card className="md:col-span-2">
          <h2 className="mb-3 text-[22px] font-bold text-ink">
            <Txt k="ez.title" />
          </h2>
          <div className="grid gap-x-6 gap-y-2 md:grid-cols-2" data-make-easier>
            {SETTINGS.map((o) => (
              <div key={o.key} className="flex items-center justify-between gap-3 border-b border-line py-1" data-setting={o.key}>
                <Toggle
                  checked={settings[o.key]}
                  onChange={(v) => patient && savePatientSettings(patient.id, { ...settings, [o.key]: v })}
                  label={<Txt k={o.label} />}
                  description={<Txt k={`${o.label}.why`} />}
                />
                <SpeakSmall textKey={`${o.label}.why`} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </RoleShell>
  );
}
