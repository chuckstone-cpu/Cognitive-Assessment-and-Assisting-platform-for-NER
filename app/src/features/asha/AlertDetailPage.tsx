import { ArrowLeft, Check, MapPin, Phone } from "lucide-react";
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Line, LineChart, YAxis } from "recharts";
import { Button, Card, RoleShell } from "@/design";
import { addDays, db, useDemoClock, useLive } from "@/data";
import { useLang, useT } from "@/i18n";
import { usePack } from "@/pack";
import { barOf, SyncButton, Txt, VisitedDialog } from "./AlertsPage";
import { useAshaAlerts, type AshaAlert } from "./useAshaAlerts";

// Alert detail (01_BUILD_SPEC section 7.11): who, where, the family phone, the reason in one sentence with a
// tiny 30-day trend, and three short steps. No domain scores, no ability numbers, no jargon.

export function AlertDetailPage() {
  const pack = usePack();
  const lang = useLang();
  const navigate = useNavigate();
  const { id } = useParams();
  const { tr } = useT();
  const { today } = useDemoClock();
  const data = useAshaAlerts();
  const [visiting, setVisiting] = useState<AshaAlert | null>(null);
  const item = data?.open.find((x) => x.patient.id === id);
  const guardian = useLive(async () => (id ? (await db.guardians.where("patientId").equals(id).first()) ?? null : null), [id]);
  const trend = useLive(async () => {
    if (!id) return [];
    const since = addDays(today, -30);
    const rows = await db.abilities.where("patientId").equals(id).filter((a) => a.date >= since).toArray();
    const bySession = new Map<string, { date: string; sum: number; n: number }>();
    for (const r of rows) {
      const s = bySession.get(r.sessionId) ?? { date: r.date, sum: 0, n: 0 };
      s.sum += r.theta;
      s.n += 1;
      bySession.set(r.sessionId, s);
    }
    return [...bySession.values()].sort((a, b) => a.date.localeCompare(b.date)).map((s) => ({ v: s.sum / s.n }));
  }, [id, today]);
  const role = tr("role.asha");
  const back = tr("a.back");

  const backButton = (
    <Button size="lg" variant="quiet" icon={ArrowLeft} onPress={() => navigate("/a")} lang={back.lang}>
      {back.text}
    </Button>
  );

  if (data && !item) {
    // Only people with an open alert can be opened here: there is no browsing of other patients.
    return (
      <RoleShell roleName={<span lang={role.lang}>{role.text}</span>} narrow>
        {backButton}
        <Card className="mt-4">
          <p className="text-[18px] text-ink" data-not-alert>
            <Txt k="a.notAlert" />
          </p>
        </Card>
      </RoleShell>
    );
  }
  if (!item) return <RoleShell roleName={<span lang={role.lang}>{role.text}</span>} narrow>{null}</RoleShell>;

  const bar = barOf(item.alert);
  const rule = item.alert.rule as "decline" | "voice" | "belowCutoff";
  const steps = pack.ashaSteps[rule] ?? [];
  const stepText = (s: { as: string; en: string }) => (lang === "as" && s.as !== "TODO-AS" ? { t: s.as, l: "as" } : { t: s.en, l: "en" });

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>} narrow>
      {backButton}
      <div className="mt-2 flex flex-col gap-4" data-alert-detail={item.patient.id}>
        <Card className="!p-4">
          <p lang={lang} className="text-[24px] font-bold text-ink">
            {item.patient.name[lang]}
          </p>
          <p className="flex flex-wrap items-center gap-x-3 text-[16px] text-ink">
            <span className="flex items-center gap-1">
              <MapPin size={18} strokeWidth={2.5} aria-hidden />
              {item.patient.village}, {item.patient.district}
            </span>
            <Txt k="a.age" vars={{ n: String(item.patient.age) }} />
          </p>
          <p className="mt-2 flex items-center gap-2 text-[18px] text-ink">
            <Phone size={20} strokeWidth={2.5} aria-hidden />
            {guardian ? (
              <a href={`tel:${guardian.phone.replace(/\s/g, "")}`} className="inline-flex min-h-[56px] items-center font-bold text-info underline">
                {guardian.name}, {guardian.phone}
              </a>
            ) : (
              <Txt k="a.noPhone" />
            )}
          </p>
        </Card>

        <Card className={`!p-4 border-2 ${bar.cls}`}>
          <p className="flex items-center gap-2 text-[16px] font-bold text-ink">
            <bar.icon size={22} strokeWidth={2.5} aria-hidden />
            <Txt k={bar.key} />
          </p>
          <p className="mt-1 text-[18px] text-ink">
            <Txt k={`a.reason.${rule}`} />
          </p>
          {trend && trend.length > 1 && (
            <div className="mt-3" data-sparkline aria-hidden>
              <p className="text-[16px] text-ink">
                <Txt k="a.trend" />
              </p>
              <LineChart width={300} height={60} data={trend}>
                <YAxis hide domain={["dataMin - 0.2", "dataMax + 0.2"]} />
                <Line type="monotone" dataKey="v" dot={false} strokeWidth={3} stroke="var(--c-ink)" isAnimationActive={false} />
              </LineChart>
            </div>
          )}
        </Card>

        <Card className="!p-4">
          <h2 className="mb-2 text-[20px] font-bold text-ink">
            <Txt k="a.what" />
          </h2>
          <ol className="flex flex-col gap-2">
            {steps.map((s, i) => {
              const x = stepText(s);
              return (
                <li key={i} className="flex gap-3 text-[18px] text-ink">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-ink">{i + 1}</span>
                  <span lang={x.l}>{x.t}</span>
                </li>
              );
            })}
          </ol>
        </Card>

        <Button size="lg" variant="secondary" icon={Check} className="w-full" onPress={() => setVisiting(item)} lang={tr("a.done").lang}>
          {tr("a.done").text}
        </Button>
      </div>
      <SyncButton />
      <VisitedDialog
        item={visiting}
        onClose={() => {
          const done = !!visiting;
          setVisiting(null);
          if (done) navigate("/a");
        }}
      />
    </RoleShell>
  );
}
