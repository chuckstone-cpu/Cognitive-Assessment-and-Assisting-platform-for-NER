import { ArrowRight, ShieldCheck, Trash2 } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Chip, Dialog, RoleShell, Toggle } from "@/design";
import { changeConsent, DEFAULT_SCOPES, useConsent, useCurrentPatient, verifyConsentLedger, withdrawAndDelete, type ConsentRow, type ConsentScopes } from "@/data";
import type { LedgerCheck } from "@/sync/ledger";
import { useT } from "@/i18n";

// Consent settings and ledger (01_BUILD_SPEC section 7.10).

const SCOPES: (keyof ConsentScopes)[] = ["games", "voice", "camera", "share", "research"];

function changed(prev: ConsentRow | undefined, cur: ConsentRow): (keyof ConsentScopes)[] {
  if (!prev) return [];
  return SCOPES.filter((k) => prev.scopes[k] !== cur.scopes[k]);
}

export function ConsentPage() {
  const navigate = useNavigate();
  const { t, tr } = useT();
  const { patientId, guardian } = useCurrentPatient();
  const { entries, latest, active } = useConsent(patientId);
  const [confirming, setConfirming] = useState(false);
  const [check, setCheck] = useState<LedgerCheck | null>(null);
  const role = tr("role.guardian");
  const title = tr("consent.title");

  const scopes = latest?.scopes ?? DEFAULT_SCOPES;
  const guardianId = latest?.guardianId ?? guardian?.id ?? `guardian-${patientId}`;
  const byName = guardian?.name ?? guardianId;

  const Txt = ({ k, vars }: { k: string; vars?: Record<string, string> }) => {
    const x = tr(k, vars);
    return <span lang={x.lang}>{x.text}</span>;
  };

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>}>
      <h1 lang={title.lang} className="mb-4 text-[28px] font-bold text-ink">
        {title.text}
      </h1>

      {!active && (
        <Card className="mb-6">
          <p className="mb-3 text-[18px] text-ink" data-no-consent>
            <Txt k={latest ? "consent.act.withdraw" : "consent.none"} />
          </p>
          <Button size="lg" icon={ArrowRight} iconSide="right" onPress={() => navigate("/g/onboarding")} lang={tr("consent.start").lang}>
            {t("consent.start")}
          </Button>
        </Card>
      )}

      {active && (
        <Card className="mb-6">
          <h2 className="mb-2 text-[22px] font-bold text-ink">
            <Txt k="consent.yourChoices" />
          </h2>
          <div className="flex flex-col gap-1">
            {SCOPES.map((k) => (
              <Toggle
                key={k}
                checked={scopes[k]}
                locked={k === "games"}
                onChange={(v) => changeConsent(patientId, guardianId, { ...scopes, [k]: v })}
                label={<Txt k={`consent.${k}`} />}
                description={<Txt k={`consent.${k}.why`} />}
              />
            ))}
          </div>
          <p className="mt-3 text-[18px] font-bold text-ink">
            <Txt k="consent.noAadhaar" />
          </p>
        </Card>
      )}

      <Card className="mb-6">
        <h2 className="mb-3 text-[22px] font-bold text-ink">
          <Txt k="consent.ledger" />
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[18px]" data-ledger>
            <thead>
              <tr className="border-b-2 border-ink text-left">
                {["time", "action", "changed", "by", "hash"].map((c) => (
                  <th key={c} className="py-2 pr-4">
                    <Txt k={`consent.col.${c}`} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(entries ?? []).map((e, i) => {
                const diff = changed(entries?.[i - 1], e);
                return (
                  <tr
                    key={e.id}
                    className={`border-b border-line align-top ${check && !check.intact && check.row === i + 1 ? "bg-warn-soft font-bold" : ""}`}
                    data-ledger-row={e.action}
                    data-broken={check && !check.intact && check.row === i + 1 ? "true" : undefined}
                  >
                    <td className="py-2 pr-4">{e.at.replace("T", " ").slice(0, 16)}</td>
                    <td className="py-2 pr-4">
                      <Txt k={`consent.act.${e.action}`} />
                    </td>
                    <td className="py-2 pr-4">
                      {e.action === "grant" || e.action === "withdraw" ? (
                        <Txt k="consent.allChoices" />
                      ) : (
                        diff.map((k) => (
                          <span key={k} className="block">
                            <Txt k={`consent.${k}`} />: <Txt k={e.scopes[k] ? "on" : "off"} />
                          </span>
                        ))
                      )}
                    </td>
                    <td className="py-2 pr-4">{e.guardianId === guardianId ? byName : e.guardianId}</td>
                    <td className="py-2 font-mono">{e.hash ? e.hash.slice(0, 10) : "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <Button size="lg" variant="secondary" icon={ShieldCheck} disabled={!entries?.length} onPress={async () => setCheck(await verifyConsentLedger(patientId))} lang={tr("consent.verify").lang}>
            {t("consent.verify")}
          </Button>
          {check && (
            <span data-ledger-check={check.intact ? "intact" : "broken"} data-broken-row={check.intact ? undefined : check.row}>
              <Chip variant={check.intact ? "positive" : "warn"} size="lg">
                {check.intact ? <Txt k="consent.intact" vars={{ n: String(check.entries) }} /> : <Txt k="consent.broken" vars={{ n: String(check.row) }} />}
              </Chip>
            </span>
          )}
        </div>
        <p className="mt-2 text-[18px] text-ink">
          <Txt k="consent.sealNote" />
        </p>
      </Card>

      {active && (
        <Card>
          <Button size="lg" variant="secondary" icon={Trash2} onPress={() => setConfirming(true)} lang={tr("consent.withdraw").lang}>
            {t("consent.withdraw")}
          </Button>
        </Card>
      )}

      <Dialog
        open={confirming}
        title={<Txt k="consent.withdraw" />}
        onClose={() => setConfirming(false)}
        actions={
          <>
            <Button size="lg" variant="secondary" onPress={() => setConfirming(false)} lang={tr("consent.cancel").lang}>
              {t("consent.cancel")}
            </Button>
            <Button
              size="lg"
              icon={Trash2}
              lang={tr("consent.withdrawYes").lang}
              onPress={async () => {
                await withdrawAndDelete(patientId, guardianId);
                setConfirming(false);
              }}
            >
              {t("consent.withdrawYes")}
            </Button>
          </>
        }
      >
        <p className="text-[18px]">
          <Txt k="consent.withdrawBody" />
        </p>
      </Dialog>
    </RoleShell>
  );
}
