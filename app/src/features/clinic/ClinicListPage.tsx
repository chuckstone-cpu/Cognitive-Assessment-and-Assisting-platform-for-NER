import { ArrowDownRight, ArrowRight, ArrowUpRight, Check, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Card, Chip, RoleShell, Toggle } from "@/design";
import { useDemoClock } from "@/data";
import { MAX_TOTAL } from "@/engine/rudas";
import { useLang, useT } from "@/i18n";
import { maskAbha, useClinicList } from "./clinicData";

export function Txt({ k, vars, className }: { k: string; vars?: Record<string, string>; className?: string }) {
  const { tr } = useT();
  const x = tr(k, vars);
  return (
    <span lang={x.lang} className={className}>
      {x.text}
    </span>
  );
}

const TREND = {
  up: { icon: ArrowUpRight, key: "c.trend.up" },
  down: { icon: ArrowDownRight, key: "c.trend.down" },
  flat: { icon: ArrowRight, key: "c.trend.flat" },
};

/** The one-line screening flag with its chip, always next to the disclaimer. */
export function FlagChip({ flagged }: { flagged: boolean }) {
  return (
    <Chip variant={flagged ? "warn" : "positive"}>
      <Txt k={flagged ? "c.below" : "c.above"} />
    </Chip>
  );
}

export function UncalibratedChip() {
  const { t } = useT();
  return <Chip variant="uncalibrated" title={t("c.uncalibratedWhy")} />;
}

/** Clinic patient list (01_BUILD_SPEC section 7.13): alerts first, a filter for flagged patients only. */
export function ClinicListPage() {
  const lang = useLang();
  const { tr } = useT();
  const { today } = useDemoClock();
  const rows = useClinicList(today);
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const role = tr("role.clinic");
  const shown = (rows ?? []).filter((r) => !flaggedOnly || r.flagged || r.alerts.length);

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>} tone="clinic">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-[28px] font-bold text-ink">
            <Txt k="c.title" />
          </h1>
          <UncalibratedChip />
        </div>
        <div className="w-64">
          <Toggle checked={flaggedOnly} onChange={setFlaggedOnly} label={<Txt k="c.flaggedOnly" />} />
        </div>
      </div>
      <Card className="!p-0 overflow-x-auto">
        <table className="w-full border-collapse text-[15px]" data-clinic-table>
          <thead>
            <tr className="border-b-2 border-ink bg-info-soft text-left">
              {["name", "age", "village", "abha", "last", "score", "trend", "alert"].map((c) => (
                <th key={c} className="px-3 py-3 font-bold">
                  <Txt k={`c.col.${c}`} />
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => {
              const tr2 = TREND[r.trend];
              return (
                <tr key={r.patient.id} className="border-b border-line align-middle" data-clinic-row={r.patient.id}>
                  <td className="px-3 py-2">
                    <Link to={`/c/patient/${r.patient.id}`} className="inline-flex min-h-[40px] items-center font-bold text-info underline">
                      <span lang={lang}>{r.patient.name[lang]}</span>
                    </Link>
                  </td>
                  <td className="px-3 py-2">{r.patient.age}</td>
                  <td className="px-3 py-2">{r.patient.village}</td>
                  <td className="px-3 py-2 font-mono">{maskAbha(r.patient.abha)}</td>
                  <td className="px-3 py-2">{r.lastSession ?? "-"}</td>
                  <td className="px-3 py-2">
                    {r.check ? (
                      <span className="flex flex-wrap items-center gap-2">
                        <b>
                          {r.check.total}/{MAX_TOTAL}
                        </b>
                        <FlagChip flagged={r.flagged} />
                      </span>
                    ) : (
                      <Txt k="c.noScore" />
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span className="flex items-center gap-1" data-trend={r.trend}>
                      <tr2.icon size={20} strokeWidth={2.5} aria-hidden />
                      <Txt k={tr2.key} />
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    {r.alerts.length ? (
                      <span className="flex flex-wrap gap-1">
                        {r.alerts.map((a) => (
                          <Chip key={a.id} variant="warn">
                            <Txt k={`c.rule.${a.rule}`} />
                          </Chip>
                        ))}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-ink">
                        <Check size={18} strokeWidth={2.5} aria-hidden />
                        <Txt k="c.none" />
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
      <p className="mt-3 flex items-center gap-2 text-[15px] text-ink">
        <TriangleAlert size={18} strokeWidth={2.5} aria-hidden />
        <Txt k="c.disclaimer" />
      </p>
    </RoleShell>
  );
}
