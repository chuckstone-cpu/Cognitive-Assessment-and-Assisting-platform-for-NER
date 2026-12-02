import { ArrowRight, Check, CircleAlert, Clock, Info, MapPin, Truck, TriangleAlert, type LucideIcon } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Dialog, EmptyState, PackImage, RoleShell } from "@/design";
import { daysBetween, db, useDemoClock, useLive, type AlertRow } from "@/data";
import { useLang, useT } from "@/i18n";
import { usePack } from "@/pack";
import { markVisited, useAshaAlerts, type AshaAlert } from "./useAshaAlerts";

// ASHA alerts (01_BUILD_SPEC section 7.11). Phone-first: one column, at most three lines per alert,
// one-tap outcomes, the main action at the bottom.

export const BAR: Record<"urgent" | "amber" | "blue", { cls: string; icon: LucideIcon; key: string }> = {
  urgent: { cls: "border-warn bg-warn-soft", icon: CircleAlert, key: "a.colour.urgent" },
  amber: { cls: "border-warn bg-warn-soft", icon: TriangleAlert, key: "a.colour.amber" },
  blue: { cls: "border-info bg-info-soft", icon: Info, key: "a.colour.blue" },
};

export function barOf(a: AlertRow) {
  return a.urgent ? BAR.urgent : a.ashaColour === "blue" ? BAR.blue : BAR.amber;
}

export function Txt({ k, vars, className }: { k: string; vars?: Record<string, string>; className?: string }) {
  const { tr } = useT();
  const x = tr(k, vars);
  return (
    <span lang={x.lang} className={className}>
      {x.text}
    </span>
  );
}

/** "What did you find?" One tap records the outcome and the alert leaves the list. */
export function VisitedDialog({ item, onClose }: { item: AshaAlert | null; onClose: () => void }) {
  const { t, tr } = useT();
  const choose = async (o: NonNullable<AlertRow["outcome"]>) => {
    if (item) await markVisited(item.alert.id, o);
    onClose();
  };
  return (
    <Dialog open={!!item} title={<Txt k="a.find" />} onClose={onClose}>
      <div className="flex flex-col gap-3 pb-2" data-outcomes>
        {(["fine", "referred", "notMet"] as const).map((o) => (
          <Button key={o} size="lg" variant="secondary" className="w-full" onPress={() => choose(o)} lang={tr(`a.out.${o}`).lang}>
            <span data-outcome={o}>{t(`a.out.${o}`)}</span>
          </Button>
        ))}
      </div>
    </Dialog>
  );
}

function AlertCard({ item, onVisited }: { item: AshaAlert; onVisited: () => void }) {
  const lang = useLang();
  const navigate = useNavigate();
  const { tr } = useT();
  const { today } = useDemoClock();
  const bar = barOf(item.alert);
  const days = Math.max(0, daysBetween(item.alert.raisedAt.slice(0, 10), today));
  return (
    <div className={`overflow-hidden rounded-large border-2 bg-card shadow-card ${bar.cls}`} data-alert={item.patient.id} data-rule={item.alert.rule}>
      <div className={`flex items-center gap-2 border-b-2 px-4 py-2 ${bar.cls}`}>
        <bar.icon size={22} strokeWidth={2.5} aria-hidden className="text-ink" />
        <Txt k={bar.key} className="text-[16px] font-bold text-ink" />
        <span className="ml-auto flex items-center gap-1 text-[16px] text-ink">
          <Clock size={18} strokeWidth={2.5} aria-hidden />
          {days === 0 ? <Txt k="a.ago.today" /> : days === 1 ? <Txt k="a.ago.day" /> : <Txt k="a.ago.days" vars={{ n: String(days) }} />}
        </span>
      </div>
      <div className="bg-card p-4">
        <p lang={lang} className="text-[20px] font-bold text-ink">
          {item.patient.name[lang]}
        </p>
        <p className="flex flex-wrap items-center gap-x-3 text-[16px] text-ink">
          <span className="flex items-center gap-1">
            <MapPin size={18} strokeWidth={2.5} aria-hidden />
            {item.patient.village}
          </span>
          <Txt k="a.age" vars={{ n: String(item.patient.age) }} />
        </p>
        <p className="mt-1 text-[16px] text-ink">
          <Txt k={`a.reason.${item.alert.rule}`} />
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Button size="lg" icon={ArrowRight} iconSide="right" className="w-full" onPress={() => navigate(`/a/patient/${item.patient.id}`)} lang={tr("a.visit").lang}>
            {tr("a.visit").text}
          </Button>
          <Button size="lg" variant="secondary" icon={Check} className="w-full" onPress={onVisited} lang={tr("a.done").lang}>
            {tr("a.done").text}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** The large button at the bottom: go and carry the data, with a badge of bundles the phone is carrying. */
export function SyncButton() {
  const navigate = useNavigate();
  const { tr } = useT();
  const carried = useLive(() => db.bundles.where("holder").equals("asha").count(), []);
  const label = tr("a.sync");
  return (
    <div className="sticky bottom-0 -mx-4 mt-6 bg-surface px-4 pb-4 pt-2" data-primary-action>
      <Button size="lg" icon={Truck} className="w-full !min-h-[64px] !text-[20px]" onPress={() => navigate("/a/sync")} lang={label.lang}>
        {label.text}
        {!!carried && (
          <span className="ml-3 inline-flex h-8 min-w-8 items-center justify-center rounded-full bg-card px-2 text-[18px] font-bold text-ink" data-carried={carried}>
            {carried}
          </span>
        )}
      </Button>
    </div>
  );
}

export function AlertsPage() {
  const pack = usePack();
  const lang = useLang();
  const { tr } = useT();
  const data = useAshaAlerts();
  const [visiting, setVisiting] = useState<AshaAlert | null>(null);
  const role = tr("role.asha");
  const greeting = tr("p.greeting", { name: pack.demo.asha.firstName[lang] });

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>} narrow>
      <h1 lang={greeting.lang} className="text-[26px] font-bold text-ink">
        {greeting.text}
      </h1>
      <p className="mb-4 text-[16px] text-ink">
        <Txt k="a.sub" />
      </p>

      {data && (
        <div className="mb-4 grid grid-cols-2 gap-3" data-counts>
          <Card className="!p-4">
            <p className="text-[20px] font-bold text-ink" data-need={data.open.length}>
              <Txt k="a.count.attention" vars={{ n: String(new Set(data.open.map((x) => x.patient.id)).size) }} />
            </p>
          </Card>
          <Card className="!p-4">
            {/* Deliberately not a link: there is no list of healthy patients to browse. */}
            <p className="text-[20px] text-ink" data-fine={data.fine}>
              <Txt k="a.count.fine" vars={{ n: String(data.fine) }} />
            </p>
          </Card>
        </div>
      )}

      <div className="flex flex-col gap-4" data-alert-list>
        {data?.open.map((item) => <AlertCard key={item.alert.id} item={item} onVisited={() => setVisiting(item)} />)}
        {data && data.open.length === 0 && (
          <Card>
            <EmptyState picture={<PackImage id={pack.homePictures.morning} size="tile" />} title={<Txt k="a.empty" className="text-[20px]" />} />
          </Card>
        )}
      </div>

      <SyncButton />
      <VisitedDialog item={visiting} onClose={() => setVisiting(null)} />
    </RoleShell>
  );
}
