import { ArrowLeft, Download, Info, TriangleAlert } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Area, CartesianGrid, ComposedChart, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, XAxis, YAxis } from "recharts";
import { Button, Card, Chip, RoleShell, Tabs } from "@/design";
import { db, DOMAIN_MAX, DOMAINS, type AcousticRow, type Domain } from "@/data";
import { cutoffFor, MAX_TOTAL, screen } from "@/engine/rudas";
import { useLang, useT } from "@/i18n";
import { usePack } from "@/pack";
import { FlagChip, Txt, UncalibratedChip } from "./ClinicListPage";
import { usePatientRecord, voiceBaseline, type PatientRecord } from "./clinicData";

// Patient record (01_BUILD_SPEC section 7.14). Clinic area: dense is fine, clinical terms allowed,
// 14px text or more, 40px targets. Every score and ability is shown with the disclaimer and UNCALIBRATED.

type TabId = "overview" | "domains" | "voice" | "record";
const TABS: TabId[] = ["overview", "domains", "voice", "record"];

const AXIS = { fontSize: 14, fill: "var(--c-ink)" };
const shortDate = (d: string) => d.slice(5);

function Disclaimer() {
  return (
    <p className="mt-2 flex items-center gap-2 text-[15px] font-bold text-ink" data-disclaimer>
      <TriangleAlert size={18} strokeWidth={2.5} aria-hidden />
      <Txt k="c.disclaimer" />
    </p>
  );
}

function Overview({ rec }: { rec: PatientRecord }) {
  const { t } = useT();
  const check = rec.check;
  const cut = cutoffFor(rec.patient.schooling);
  // The last four weekly checks (practice sessions have no total), newest first, each flagged by engine/rudas.
  const checks = rec.sessions
    .filter((s) => s.kind === "check" && s.total !== null)
    .slice(-4)
    .reverse();
  const events = rec.alerts.map((a) => {
    const day = a.raisedAt.slice(0, 10);
    const near = [...rec.theta].reverse().find((p) => p.date <= day) ?? rec.theta.at(-1);
    return { id: a.id, rule: a.rule, x: near?.date, y: near?.theta };
  });
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-6 md:grid-cols-[minmax(280px,1fr)_2fr]">
        <Card>
          <p className="text-[15px] font-bold text-ink">{check ? <Txt k="c.latest" vars={{ date: check.date }} /> : <Txt k="c.noScore" />}</p>
          {check && (
            <>
              <p className="text-[56px] font-bold leading-tight text-ink" data-total={check.total}>
                {check.total}
                <span className="text-[28px]">/{MAX_TOTAL}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <FlagChip flagged={screen(check.total!, rec.patient.schooling).flagged} />
              </div>
            </>
          )}
          <p className="mt-2 text-[15px] text-ink">
            <Txt k="c.cutoff" vars={{ n: String(cut) }} />
          </p>
          {checks.length > 0 && (
            <table className="mt-3 w-full border-collapse text-[15px] text-ink" data-check-history>
              <caption className="text-left text-[15px] font-bold">
                <Txt k="c.checkHistory" />
              </caption>
              <tbody>
                {checks.map((c) => (
                  <tr
                    key={c.id}
                    className="border-b border-line"
                    data-check-row={c.date}
                    data-check-total={c.total}
                    data-flagged={screen(c.total!, rec.patient.schooling).flagged}
                  >
                    <td className="py-1 pr-2">{c.date}</td>
                    <td className="py-1 pr-2 font-bold">
                      {c.total}/{MAX_TOTAL}
                    </td>
                    <td className="py-1">
                      <FlagChip flagged={screen(c.total!, rec.patient.schooling).flagged} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="mt-2 text-[15px] text-ink">
            <Txt k="c.practiceNote" />
          </p>
          <Disclaimer />
        </Card>
        <Card>
          <h2 className="mb-3 text-[20px] font-bold text-ink">
            <Txt k="c.domainScores" />
          </h2>
          <div className="flex flex-col gap-2" data-domain-bars>
            {DOMAINS.map((d) => {
              const score = check?.domains[d]?.score ?? 0;
              const max = DOMAIN_MAX[d];
              return (
                <div key={d} className="grid grid-cols-[150px_1fr_60px] items-center gap-3 text-[15px]" data-domain={d} data-max={max}>
                  <span className="flex items-center gap-1 font-bold text-ink">
                    <Txt k={`c.domain.${d}`} />
                    {d === "praxis" && (
                      <span title={t("c.praxisNote")} className="inline-flex">
                        <Info size={16} strokeWidth={2.5} aria-label="praxis note" />
                      </span>
                    )}
                  </span>
                  <span className="h-5 overflow-hidden rounded-full border border-ink bg-card">
                    <span className="block h-full bg-info" style={{ width: `${(100 * score) / max}%` }} />
                  </span>
                  <span className="text-right font-bold text-ink">
                    {score}/{max}
                  </span>
                </div>
              );
            })}
            <div className="grid grid-cols-[150px_1fr_60px] gap-3 border-t border-line pt-2 text-[15px] font-bold text-ink">
              <span>Total</span>
              <span />
              <span className="text-right" data-domain-total>
                {check?.total ?? 0}/{DOMAINS.reduce((a, d) => a + DOMAIN_MAX[d], 0)}
              </span>
            </div>
          </div>
          <Disclaimer />
        </Card>
      </div>

      <Card>
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <h2 className="text-[20px] font-bold text-ink">
            <Txt k="c.ability" />
          </h2>
          <UncalibratedChip />
        </div>
        <div className="h-[300px]" data-ability-chart data-points={rec.theta.length} data-last-date={rec.theta.at(-1)?.date ?? ""} data-last-theta={rec.theta.at(-1)?.theta ?? ""}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rec.theta} margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid stroke="var(--c-line)" vertical={false} />
              <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} minTickGap={40} />
              <YAxis tick={AXIS} width={50} domain={["dataMin - 0.3", "dataMax + 0.3"]} tickFormatter={(v: number) => v.toFixed(1)} />
              <Area dataKey="band" stroke="none" fill="var(--c-info-soft)" fillOpacity={1} isAnimationActive={false} />
              {rec.baseline !== null && <ReferenceLine y={rec.baseline} stroke="var(--c-ink)" strokeDasharray="8 6" strokeWidth={2} />}
              <Line dataKey="theta" stroke="var(--c-ink)" strokeWidth={2.5} dot={false} isAnimationActive={false} />
              {events.map((e) => e.x && <ReferenceDot key={e.id} x={e.x} y={e.y} r={8} fill="var(--c-warn)" stroke="var(--c-ink)" strokeWidth={2} />)}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-[15px] text-ink" data-legend>
          <li className="flex items-center gap-2">
            <span className="h-1 w-6 bg-ink" /> <Txt k="c.legend.theta" />
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-6 bg-info-soft" /> <Txt k="c.legend.band" />
          </li>
          <li className="flex items-center gap-2">
            <span className="w-6 border-t-2 border-dashed border-ink" /> <Txt k="c.legend.baseline" />
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full border-2 border-ink bg-warn" /> <Txt k="c.legend.event" />
            {events.map((e) => (
              <Chip key={e.id} variant="warn">
                <Txt k={`c.rule.${e.rule}`} />
              </Chip>
            ))}
          </li>
        </ul>
        <Disclaimer />
      </Card>
    </div>
  );
}

function Domains({ rec }: { rec: PatientRecord }) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <UncalibratedChip />
        <span className="flex items-center gap-2 text-[15px] text-ink">
          <span className="h-1 w-6 bg-ink" /> <Txt k="c.domainTheta" />
          <span className="ml-4 h-1 w-6 bg-info opacity-60" /> <Txt k="c.domainRt" />
        </span>
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {DOMAINS.map((d: Domain) => {
          const pts = rec.domains[d];
          const last5 = pts.slice(-5).reverse();
          return (
            <Card key={d} className="!p-4" data-domain-card={d}>
              <h3 className="mb-1 text-[17px] font-bold text-ink">
                <Txt k={`c.domain.${d}`} />
              </h3>
              <div className="h-[150px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={pts} margin={{ top: 6, right: 6, bottom: 0, left: -10 }}>
                    <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} minTickGap={50} />
                    <YAxis yAxisId="t" tick={AXIS} width={44} tickFormatter={(v: number) => v.toFixed(1)} domain={["dataMin - 0.2", "dataMax + 0.2"]} />
                    <YAxis yAxisId="rt" orientation="right" hide domain={["dataMin", "dataMax"]} />
                    <Line yAxisId="rt" dataKey="rtS" stroke="var(--c-info)" strokeOpacity={0.5} dot={false} strokeWidth={1.5} isAnimationActive={false} />
                    <Line yAxisId="t" dataKey="theta" stroke="var(--c-ink)" dot={false} strokeWidth={2} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <table className="mt-2 w-full border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-ink text-left">
                    {["date", "items", "correct", "rt"].map((c) => (
                      <th key={c} className="py-1 pr-2">
                        <Txt k={`c.col.${c}`} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {last5.map((p) => (
                    <tr key={p.date} className="border-b border-line">
                      <td className="py-1 pr-2">{p.date}</td>
                      <td className="py-1 pr-2">{p.items}</td>
                      <td className="py-1 pr-2">{Number.isInteger(p.correct) ? p.correct : p.correct.toFixed(2)}</td>
                      <td className="py-1 pr-2">{p.rtS ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          );
        })}
      </div>
      <Disclaimer />
    </div>
  );
}

const VOICE: { key: keyof AcousticRow; label: string }[] = [
  { key: "f0SdSemitones", label: "c.voice.f0" },
  { key: "jitterPct", label: "c.voice.jitter" },
  { key: "shimmerPct", label: "c.voice.shimmer" },
  { key: "pauseMeanS", label: "c.voice.pause" },
];

function Voice({ rec }: { rec: PatientRecord }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[15px] text-ink">
        <Txt k="c.voice.baseline" />
      </p>
      <div className="grid gap-4 md:grid-cols-2">
        {VOICE.map((v) => {
          const base = voiceBaseline(rec.acoustics, v.key);
          return (
            <Card key={v.key} className="!p-4" data-voice-chart={v.key} data-voice-points={rec.acoustics.length}>
              <h3 className="mb-1 text-[17px] font-bold text-ink">
                <Txt k={v.label} />
              </h3>
              <div className="h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={rec.acoustics} margin={{ top: 6, right: 10, bottom: 0, left: -6 }}>
                    <CartesianGrid stroke="var(--c-line)" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={shortDate} tick={AXIS} minTickGap={50} />
                    <YAxis tick={AXIS} width={48} domain={[(min: number) => Math.min(min, base?.lo ?? min) * 0.9, (max: number) => Math.max(max, base?.hi ?? max) * 1.05]} tickFormatter={(x: number) => (Math.abs(x) < 1 ? x.toFixed(2) : x.toFixed(1))} />
                    {base && <ReferenceArea y1={base.lo} y2={base.hi} fill="var(--c-positive-soft)" fillOpacity={1} ifOverflow="extendDomain" />}
                    <Line dataKey={v.key as string} stroke="var(--c-ink)" strokeWidth={2} dot={false} isAnimationActive={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          );
        })}
      </div>
      <p className="flex items-center gap-2 text-[15px] font-bold text-ink" data-voice-note>
        <Info size={18} strokeWidth={2.5} aria-hidden />
        <Txt k="c.voice.note" />
      </p>
    </div>
  );
}

/** Placeholder FHIR R4 shape for Phase A (task C2 builds and validates the real bundle). */
function placeholderBundle(rec: PatientRecord, stateName: string) {
  const pid = `patient-${rec.patient.id}`;
  return {
    resourceType: "Bundle",
    type: "collection",
    meta: { tag: [{ code: "placeholder", display: "Phase A placeholder; the validated bundle is built in task C2" }] },
    entry: [
      {
        resource: {
          resourceType: "Patient",
          id: pid,
          identifier: [{ system: "https://healthid.ndhm.gov.in", value: rec.patient.abha }],
          name: [{ text: rec.patient.name.en }],
          gender: rec.patient.sex,
          birthDate: String(rec.patient.birthYear),
          address: [{ district: rec.patient.district, state: stateName }],
        },
      },
      ...(rec.check
        ? DOMAINS.map((d) => ({
            resource: {
              resourceType: "Observation",
              status: "final",
              category: [{ coding: [{ code: "survey" }] }],
              code: { coding: [{ system: "https://xoworoni.example/CodeSystem/rudas-proxy", code: d }], text: `RUDAS-style digital proxy: ${d}` },
              subject: { reference: `Patient/${pid}` },
              effectiveDateTime: rec.check!.date,
              valueInteger: rec.check!.domains[d]?.score ?? null,
            },
          }))
        : []),
    ],
  };
}

function JsonNode({ name, value, depth }: { name: string; value: unknown; depth: number }) {
  if (value !== null && typeof value === "object") {
    const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(value);
    return (
      <details open={depth < 2} className="ml-4">
        <summary className="cursor-pointer py-0.5 font-bold">
          {name} {Array.isArray(value) ? `[${value.length}]` : "{}"}
        </summary>
        {entries.map(([k, v]) => (
          <JsonNode key={k} name={k} value={v} depth={depth + 1} />
        ))}
      </details>
    );
  }
  return (
    <div className="ml-8 py-0.5">
      <span className="font-bold">{name}</span>: <span>{JSON.stringify(value)}</span>
    </div>
  );
}

function Record({ rec }: { rec: PatientRecord }) {
  const { t, tr } = useT();
  const pack = usePack();
  const bundle = useMemo(() => placeholderBundle(rec, pack.name.en), [rec, pack.name.en]);
  const [notes, setNotes] = useState<string | null>(null);
  const key = `notes:${rec.patient.id}`;
  useEffect(() => {
    void db.settings.get(key).then((r) => setNotes(typeof r?.value === "string" ? r.value : ""));
  }, [key]);
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: "application/fhir+json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${rec.patient.id}-fhir-placeholder.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  const scopes = rec.consent?.action !== "withdraw" ? rec.consent?.scopes : undefined;
  return (
    <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
      <Card>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[20px] font-bold text-ink">
            <Txt k="c.fhir" />
          </h2>
          <Button icon={Download} onPress={download} lang={tr("c.download").lang}>
            {t("c.download")}
          </Button>
        </div>
        <p className="mb-2 flex items-center gap-2 text-[15px] text-ink">
          <Chip variant="info">placeholder</Chip>
          <Txt k="c.fhirPlaceholder" />
        </p>
        <div className="max-h-[460px] overflow-auto rounded-medium border border-line bg-surface p-3 font-mono text-[14px] text-ink" data-fhir-viewer>
          <JsonNode name="Bundle" value={bundle} depth={0} />
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <UncalibratedChip />
        </div>
        <Disclaimer />
      </Card>
      <div className="flex flex-col gap-6">
        <Card>
          <h2 className="mb-2 text-[20px] font-bold text-ink">
            <Txt k="c.consentPanel" />
          </h2>
          {scopes ? (
            <ul className="text-[15px] text-ink" data-consent-panel>
              {(["games", "voice", "camera", "share", "research"] as const).map((s) => (
                <li key={s} className="flex justify-between gap-3 border-b border-line py-1">
                  <Txt k={`consent.${s}`} />
                  <b>
                    <Txt k={scopes[s] ? "on" : "off"} />
                  </b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px] text-ink">
              <Txt k={rec.consent ? "c.consent.withdrawn" : "c.consent.none"} />
            </p>
          )}
        </Card>
        <Card>
          <label htmlFor="notes" className="mb-2 block text-[20px] font-bold text-ink">
            <Txt k="c.notes" />
          </label>
          <textarea
            id="notes"
            rows={6}
            value={notes ?? ""}
            disabled={notes === null}
            onChange={(e) => {
              setNotes(e.target.value);
              void db.settings.put({ key, value: e.target.value });
            }}
            className="w-full rounded-medium border-2 border-ink bg-card p-3 text-[15px] text-ink"
          />
          <p className="text-[14px] text-ink">
            <Txt k="c.notesSaved" />
          </p>
        </Card>
      </div>
    </div>
  );
}

export function PatientRecordPage() {
  const { id } = useParams();
  const lang = useLang();
  const { tr } = useT();
  const [params, setParams] = useSearchParams();
  const rec = usePatientRecord(id);
  const tab = (TABS.includes(params.get("tab") as TabId) ? params.get("tab") : "overview") as TabId;
  const role = tr("role.clinic");
  const back = tr("c.back");

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>} tone="clinic">
      <Link to="/c" className="mb-3 inline-flex min-h-[40px] items-center gap-2 text-[15px] font-bold text-info underline" lang={back.lang}>
        <ArrowLeft size={18} strokeWidth={2.5} aria-hidden />
        {back.text}
      </Link>
      {rec === null && (
        <p className="text-[16px]">
          <Txt k="c.notFound" />
        </p>
      )}
      {rec && (
        <>
          <Card className="mb-4 !p-4" data-record-header={rec.patient.id}>
            <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 text-[15px] text-ink">
              <h1 lang={lang} className="text-[26px] font-bold">
                {rec.patient.name[lang]}
              </h1>
              <span>
                {rec.patient.age}, {rec.patient.sex}
              </span>
              <span>
                {rec.patient.village}, {rec.patient.district}
              </span>
              <span className="font-mono">ABHA {rec.patient.abha ? `XX-XXXX-XXXX-${rec.patient.abha.slice(-4)}` : "-"}</span>
              <Txt k="c.schooling" vars={{ band: rec.patient.schooling }} />
              <span>
                <Txt k="c.guardian" />: {rec.guardian?.name ?? "-"}
              </span>
              <Chip variant={rec.consent && rec.consent.action !== "withdraw" ? "positive" : "warn"}>
                <Txt k={rec.consent ? (rec.consent.action === "withdraw" ? "c.consent.withdrawn" : "c.consent.active") : "c.consent.none"} />
              </Chip>
            </div>
          </Card>
          <Tabs
            tabs={TABS.map((t) => ({ id: t, label: <Txt k={`c.tab.${t}`} /> }))}
            value={tab}
            onChange={(t) => setParams({ tab: t }, { replace: true })}
          />
          <div className="mt-4" data-tab={tab}>
            {tab === "overview" && <Overview rec={rec} />}
            {tab === "domains" && <Domains rec={rec} />}
            {tab === "voice" && <Voice rec={rec} />}
            {tab === "record" && <Record rec={rec} />}
          </div>
        </>
      )}
    </RoleShell>
  );
}
