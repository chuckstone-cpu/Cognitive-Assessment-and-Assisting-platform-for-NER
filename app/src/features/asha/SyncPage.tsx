import { ArrowDown, ArrowRight, Building2, FileDown, FileUp, Lock, MailCheck, PackageOpen, Smartphone, Tablet, Upload, Download, type LucideIcon } from "lucide-react";
import { useRef, useState } from "react";
import { Button, Card, Chip, Dialog, RoleShell, Toggle } from "@/design";
import { collectBundles, daysBetween, db, deliverBundles, hashString, importBundleFile, useDemoClock, useDemoStore, useLive, type BundleRow } from "@/data";
import { bundleFile } from "@/sync/bundle";
import { BundleError } from "@/sync/crypto";
import { useT } from "@/i18n";
import { Txt } from "./AlertsPage";

// Data-mule sync (01_BUILD_SPEC section 7.12): delay-tolerant networking in fifteen seconds.
// Moving bundles between devices is simulated (a real one needs a native app), but the bundles are real: each
// is an AES-256-GCM encrypted FHIR bundle with a SHA-256 seal (task C3), and "deliver" decrypts and merges it.
// Saving a bundle as a file and loading it back is the one real transport.

const STEP_MS = 400; // each card slides in turn

type Holder = BundleRow["holder"];

const COLUMNS: { holder: Holder; icon: LucideIcon; title: string }[] = [
  { holder: "tablet", icon: Tablet, title: "sync.tablet" },
  { holder: "asha", icon: Smartphone, title: "sync.phone" },
  { holder: "clinic", icon: Building2, title: "sync.centre" },
];

const STATUS: Record<Holder, string> = { tablet: "sync.stored", asha: "sync.carried", clinic: "sync.delivered" };

function initials(name: string): string {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** A short, stable bundle id for the cards (8 hex characters). */
const shortId = (id: string) => hashString(id).toString(16).padStart(8, "0");

export function SyncPage() {
  const { t, tr } = useT();
  const { today } = useDemoClock();
  const network = useDemoStore((s) => s.network);
  const setNetwork = useDemoStore((s) => s.setNetwork);
  const bundles = useLive(() => db.bundles.toArray(), []);
  const patients = useLive(async () => new Map((await db.patients.toArray()).map((p) => [p.id, p])), []);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<BundleRow | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const role = tr("role.asha");
  const title = tr("sync.title");
  const canDeliver = network.phc || network.asha4g;

  const move = async (to: "asha" | "clinic") => {
    setBusy(true);
    setMessage(null);
    try {
      // Collect also brings back the health centre's receipts; deliver decrypts and merges each bundle.
      const step = async () => {
        await wait(STEP_MS);
      };
      const moved = to === "asha" ? await collectBundles(step) : await deliverBundles(step);
      if (to === "clinic" && moved.length) setMessage({ ok: true, text: t("sync.clinicView", { n: String(moved.length) }) });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof BundleError ? `${t("sync.importFailed")} ${e.message}` : String(e) });
    } finally {
      setBusy(false);
    }
  };

  const saveFile = (b: BundleRow) => {
    const url = URL.createObjectURL(new Blob([bundleFile(b)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${shortId(b.id)}.bundle.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadFile = async (file: File | undefined) => {
    if (!file) return;
    setMessage(null);
    try {
      await importBundleFile(await file.text());
      setMessage({ ok: true, text: t("sync.imported") });
    } catch (e) {
      setMessage({ ok: false, text: e instanceof BundleError ? `${t("sync.importFailed")} ${e.message}` : String(e) });
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  };

  const card = (b: BundleRow, i: number) => {
    const p = patients?.get(b.patientId);
    const age = Math.max(0, daysBetween(b.createdAt.slice(0, 10), today));
    return (
      <div
        key={b.id}
        data-bundle={b.id}
        data-holder={b.holder}
        className="animate-[bundle-in_400ms_ease-out_both] rounded-medium border-2 border-ink bg-card p-3"
        style={{ animationDelay: `${i * 60}ms` }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2 font-mono text-[16px] font-bold text-ink">
            <Lock size={18} strokeWidth={2.5} aria-hidden />
            {shortId(b.id)}
          </span>
          <Chip variant={b.holder === "clinic" ? "positive" : b.holder === "asha" ? "info" : "warn"} size="lg">
            <Txt k={STATUS[b.holder]} />
          </Chip>
        </div>
        <p className="mt-1 text-[16px] text-ink">
          {p ? initials(p.name.en) : "?"} · {(b.sizeBytes / 1000).toFixed(1)} kB · {age === 0 ? <Txt k="sync.newToday" /> : age === 1 ? <Txt k="sync.oneDay" /> : <Txt k="sync.old" vars={{ n: String(age) }} />}
        </p>
      </div>
    );
  };

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h1 lang={title.lang} className="text-[26px] font-bold text-ink">
          {title.text}
        </h1>
        <Chip variant="simulated" size="lg" title={t("sync.simulated")} />
      </div>

      <Card className="mb-4 !p-4" data-connectivity>
        <div className="grid gap-1 md:grid-cols-3">
          <Toggle checked={network.village} onChange={(v) => setNetwork({ village: v })} label={<Txt k="sync.village" />} description={<Txt k={network.village ? "sync.4g" : "sync.none"} />} />
          <Toggle checked={network.asha4g} onChange={(v) => setNetwork({ asha4g: v })} label={<Txt k="sync.ashaSignal" />} description={<Txt k={network.asha4g ? "sync.4g" : "sync.none"} />} />
          <Toggle checked={network.phc} onChange={(v) => setNetwork({ phc: v })} label={<Txt k="sync.phcSignal" />} description={<Txt k={network.phc ? "sync.broadband" : "sync.offline"} />} />
        </div>
      </Card>

      <div className="grid items-start gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr]" data-sync-columns>
        {COLUMNS.map((c, ci) => {
          const here = (bundles ?? []).filter((b) => b.holder === c.holder).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
          const receipts = c.holder === "tablet" ? (bundles ?? []).filter((b) => b.holder === "clinic" && b.receiptAt) : [];
          return [
            <Card key={c.holder} className="!p-4" data-column={c.holder}>
              <h2 className="mb-3 flex items-center gap-2 text-[20px] font-bold text-ink">
                <c.icon size={28} strokeWidth={2.5} aria-hidden />
                <Txt k={c.title} />
              </h2>
              <div className="flex min-h-[80px] flex-col gap-2">
                {here.map(card)}
                {here.length === 0 && (
                  <p className="text-[16px] text-ink">
                    <Txt k="sync.empty" />
                  </p>
                )}
                {receipts.map((b) => (
                  <p key={`r-${b.id}`} className="flex items-center gap-2 text-[16px] text-ink" data-receipt={b.id}>
                    <MailCheck size={20} strokeWidth={2.5} aria-hidden />
                    <Txt k="sync.receipt" /> · {shortId(b.id)}
                  </p>
                ))}
              </div>
            </Card>,
            ci < 2 && (
              <div key={`arrow-${ci}`} className="flex items-center justify-center text-ink" aria-hidden>
                <ArrowRight size={36} strokeWidth={2.5} strokeDasharray="4 4" className="hidden md:block" />
                <ArrowDown size={32} strokeWidth={2.5} strokeDasharray="4 4" className="md:hidden" />
              </div>
            ),
          ];
        })}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button size="lg" variant="quiet" icon={PackageOpen} onPress={() => setOpen([...(bundles ?? [])].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0] ?? null)} lang={tr("sync.open").lang}>
          {t("sync.open")}
        </Button>
        <Button size="lg" variant="quiet" icon={FileUp} onPress={() => fileInput.current?.click()} lang={tr("sync.import").lang}>
          {t("sync.import")}
        </Button>
        <input ref={fileInput} type="file" accept=".json,application/json" className="hidden" data-bundle-input onChange={(e) => void loadFile(e.target.files?.[0])} />
      </div>
      {message && (
        <p className="mt-2 text-[16px] font-bold text-ink" role="status" data-sync-message={message.ok ? "ok" : "failed"}>
          {message.text}
        </p>
      )}

      <div className="sticky bottom-0 -mx-4 mt-4 flex flex-col gap-3 bg-surface px-4 pb-4 pt-2 md:flex-row" data-primary-action>
        <Button size="lg" icon={Upload} className="w-full !min-h-[64px]" disabled={busy} onPress={() => move("asha")} lang={tr("sync.collect").lang}>
          <span data-collect>{t("sync.collect")}</span>
        </Button>
        <div className="flex w-full flex-col gap-1">
          <Button size="lg" variant="secondary" icon={Download} className="w-full !min-h-[64px]" disabled={busy || !canDeliver} onPress={() => move("clinic")} lang={tr("sync.deliver").lang}>
            <span data-deliver data-enabled={canDeliver}>
              {t("sync.deliver")}
            </span>
          </Button>
          {!canDeliver && (
            <p className="text-[16px] font-bold text-ink" data-need-signal>
              <Txt k="sync.needSignal" />
            </p>
          )}
        </div>
      </div>

      <Dialog open={!!open} title={<Txt k="sync.envelope" />} onClose={() => setOpen(null)}>
        {open && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[16px]" data-envelope>
            <dt className="font-bold"><Txt k="sync.source" /></dt>
            <dd className="font-mono">{open.source}</dd>
            <dt className="font-bold"><Txt k="sync.destination" /></dt>
            <dd className="font-mono">{open.destination}</dd>
            <dt className="font-bold"><Txt k="sync.created" /></dt>
            <dd>{open.createdAt.replace("T", " ")}</dd>
            <dt className="font-bold"><Txt k="sync.lifetime" /></dt>
            <dd>
              <Txt k="sync.days" vars={{ n: String(open.lifetimeDays) }} />
            </dd>
            <dt className="font-bold"><Txt k="sync.size" /></dt>
            <dd>{(open.sizeBytes / 1000).toFixed(1)} kB</dd>
            <dt className="font-bold"><Txt k="sync.sha" /></dt>
            <dd className="break-all font-mono">{open.sha256 ?? "-"}</dd>
            <dt className="font-bold"><Txt k="sync.payload" /></dt>
            <dd className="break-all font-mono" data-cipher-preview>{open.payloadCipher ? `${open.payloadCipher.slice(0, 60)}…` : "-"}</dd>
            <dd className="col-span-2 mt-2 text-[16px]" data-crypto-note>
              <Txt k="sync.cryptoNote" />
            </dd>
            <dd className="col-span-2 mt-2">
              <Button size="lg" variant="secondary" icon={FileDown} onPress={() => saveFile(open)} lang={tr("sync.export").lang}>
                {t("sync.export")}
              </Button>
            </dd>
          </dl>
        )}
      </Dialog>
    </RoleShell>
  );
}
