import { ArrowRight, Check, Ear, Hand, Play, Plus, RotateCcw, Trash2 } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  AppMark,
  BigChoice,
  Button,
  Card,
  Chip,
  Dialog,
  EmptyState,
  GamosaBorder,
  HelperButton,
  HelperStrip,
  HomeButton,
  IconTile,
  LangToggle,
  PackImage,
  PatientModeContext,
  PatientShell,
  ProgressDots,
  RoleShell,
  SpeakButton,
  Stat,
  StepHeader,
  Tabs,
  Toggle,
  type ChipVariant,
} from "@/design";
import { body as bodyGame } from "@/games";
import { useT } from "@/i18n";
import { usePack } from "@/pack";

// Design-system kitchen sink (01_BUILD_SPEC section 7.16): every component in every variant.

const TOKENS: [string, string][] = [
  ["--c-primary", "gamosa red: primary buttons, active states, border motif"],
  ["--c-primary-ink", "text on primary"],
  ["--c-surface", "unbleached cotton: page background"],
  ["--c-card", "cards"],
  ["--c-line", "hairlines, card borders"],
  ["--c-accent", "muga gold: rewards, highlights. Never as text on light"],
  ["--c-accent-soft", "icon tile background"],
  ["--c-positive", "tea green: done, safe"],
  ["--c-positive-soft", "soft green"],
  ["--c-info", "Brahmaputra blue: clinic, links, neutral info"],
  ["--c-info-soft", "soft blue"],
  ["--c-warn", "amber-brown: alerts that need attention"],
  ["--c-warn-soft", "soft amber"],
  ["--c-ink", "body text"],
  ["--c-ink-soft", "secondary text"],
];

const CHIPS: ChipVariant[] = ["simulated", "uncalibrated", "offline", "positive", "warn", "info"];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10" data-section={title}>
      <h2 className="r-title border-b border-line pb-1">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-5">
      <div className="r-small mb-2 font-bold text-ink-soft">{label}</div>
      <div className="flex flex-wrap items-center gap-6">{children}</div>
    </div>
  );
}

function Palette() {
  const [hex, setHex] = useState<Record<string, string>>({});
  useEffect(() => {
    const style = getComputedStyle(document.documentElement);
    setHex(Object.fromEntries(TOKENS.map(([name]) => [name, style.getPropertyValue(name).trim()])));
  }, []);
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-4">
      {TOKENS.map(([name, use]) => (
        <div key={name} className="overflow-hidden rounded-medium border border-line bg-card">
          <div className="h-16 border-b border-line" style={{ background: `var(${name})` }} />
          <div className="p-3">
            <code className="text-[14px] font-bold">{name}</code>
            <div className="text-[14px]" data-token-hex={name}>
              {hex[name]}
            </div>
            <div className="r-small text-ink-soft">{use}</div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PressPad() {
  const [count, setCount] = useState(0);
  return (
    <PatientModeContext.Provider value={true}>
      <div className="patient-area flex items-center gap-8 rounded-large border border-line bg-card p-8" data-press-pad>
        <Button variant="primary" size="xl" icon={Hand} onPress={() => setCount((n) => n + 1)}>
          Press pad
        </Button>
        <div className="r-big">
          Activations: <span data-press-count>{count}</span>
        </div>
        <Button variant="secondary" icon={RotateCcw} onPress={() => setCount(0)}>
          Reset
        </Button>
      </div>
    </PatientModeContext.Provider>
  );
}

/** A box that fixed-position children treat as the screen, so a whole shell can be shown inside the page. */
function Frame({ width, height, children }: { width: number; height: number; children: ReactNode }) {
  return (
    <div
      className="relative overflow-hidden rounded-medium border-2 border-ink"
      style={{ width, height, transform: "translateZ(0)", maxWidth: "100%" }}
    >
      {children}
    </div>
  );
}

export function ComponentsPage() {
  const pack = usePack();
  const { t, tr } = useT();
  const [selected, setSelected] = useState(true);
  const [dialog, setDialog] = useState(false);
  const [tab, setTab] = useState<"one" | "two" | "three">("one");
  const [toggle, setToggle] = useState(true);
  const [showHits, setShowHits] = useState(() => new URLSearchParams(location.search).get("hits") === "1");
  const s = (key: string) => pack.strings[key];
  const ready = tr("common.ready");
  const next = tr("common.next");
  const done = tr("common.done");

  return (
    <div className="min-h-screen bg-surface text-ink">
      <GamosaBorder position="top" />
      <main className="mx-auto max-w-[1180px] px-6 pb-16">
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <h1 className="r-title">Design system</h1>
          <LangToggle />
        </div>
        <p className="r-body text-ink-soft">
          Every component in every variant. The patient screen as the audit sees it:{" "}
          <Link to="/dev/components/patient-sample" className="font-bold text-info underline">
            patient sample
          </Link>
          .
        </p>

        <Section title="Brand">
          <Row label="AppMark with wordmark, and at 40px without">
            <AppMark />
            <AppMark size={40} wordmark={false} />
          </Row>
          <Row label="GamosaBorder (28px, exact tile from the spec, centred)">
            <div className="w-full">
              <GamosaBorder />
            </div>
          </Row>
        </Section>

        <Section title="Colour palette">
          <Palette />
        </Section>

        <Section title="Type">
          <div className="grid gap-8 md:grid-cols-2">
            <Card>
              <div className="r-small font-bold text-ink-soft">Patient area</div>
              {[
                ["p-title", "Screen title 40 / 700", "p.finished.title"],
                ["p-instruction", "Instruction 32 / 600", "g1.learn"],
                ["p-label", "Picture label 28 / 600", "g1.title"],
                ["p-body", "Body and smallest 24 / 400", "p.finished.body"],
              ].map(([cls, label, key]) => (
                <div key={cls} className="mt-4">
                  <div className="r-small text-ink-soft">{label}</div>
                  <div lang="as" className={cls}>
                    {s(key).as}
                  </div>
                  <div className={cls}>{s(key).en}</div>
                </div>
              ))}
            </Card>
            <Card>
              <div className="r-small font-bold text-ink-soft">Other areas</div>
              {[
                ["r-title", "Screen title 28 / 700", "consent.title"],
                ["r-big", "Big label 20 / 600", "g.state.watch"],
                ["r-body", "Body 16 / 400", "consent.why"],
                ["r-small", "Small 13 / 400", "consent.noAadhaar"],
              ].map(([cls, label, key]) => (
                <div key={cls} className="mt-4">
                  <div className="r-small text-ink-soft">{label}</div>
                  <div lang="as" className={cls}>
                    {s(key).as}
                  </div>
                  <div className={cls}>{s(key).en}</div>
                </div>
              ))}
              <div className="mt-4 r-small text-ink-soft">Letters to check in the line below: ra, wa, the chandrabindu and stacked conjuncts</div>
              <div lang="as" className="p-instruction">
                {s("app.name").as} · {s("g.state.steady").as}
              </div>
            </Card>
          </div>
        </Section>

        <Section title="Button">
          <Row label="xl (patient): primary, secondary, disabled">
            <Button size="xl" variant="primary" icon={Play} lang={ready.lang}>
              {ready.text}
            </Button>
            <Button size="xl" variant="secondary" icon={ArrowRight} iconSide="right" lang={next.lang}>
              {next.text}
            </Button>
            <Button size="xl" variant="primary" icon={Check} disabled lang={done.lang}>
              {done.text}
            </Button>
          </Row>
          <Row label="md: primary, secondary, quiet, disabled">
            <Button variant="primary" icon={Plus}>
              Primary
            </Button>
            <Button variant="secondary" icon={Check}>
              Secondary
            </Button>
            <Button variant="quiet" icon={Trash2}>
              Quiet
            </Button>
            <Button variant="primary" icon={Check} disabled>
              Disabled
            </Button>
          </Row>
        </Section>

        <Section title="Touch handling (usePress)">
          <p className="r-body mb-3 text-ink-soft">
            Fires on finger-up. A long hold counts once, a press that slides counts, a second tap within 600ms is
            ignored. Patient controls show a 6px outline while pressed and play a low tock.
          </p>
          <PressPad />
        </Section>

        <Section title="Patient controls">
          <Row label="SpeakButton (idle, speaking) and HomeButton, 96px">
            <SpeakButton label={t("common.listen")} />
            <SpeakButton label={t("common.listen")} speaking />
            <HomeButton label={t("common.home")} />
          </Row>
          <Row label="ProgressDots: start, middle, finished">
            <ProgressDots done={0} current={0} />
            <ProgressDots done={3} current={3} />
            <ProgressDots done={6} current={null} />
          </Row>
          <Row label="BigChoice: photo at rest, photo selected (press to toggle), icon">
            <BigChoice assetId="tea_cup" />
            <BigChoice assetId="eggs" selected={selected} onPress={() => setSelected((v) => !v)} />
            <BigChoice icon={Ear} label={tr("common.listen")} />
          </Row>
          <Row label="HelperStrip (64px buttons, 18px text)">
            <HelperStrip>
              <HelperButton icon={Check} label={tr("body.did")} />
              <HelperButton label={tr("body.didnot")} />
              <HelperButton icon={RotateCcw} label={tr("common.again")} />
            </HelperStrip>
          </Row>
          <Row label="PatientShell (fixed zones, shown in a 1024x600 frame)">
            <Frame width={1024} height={600}>
              <PatientShell
                instruction={tr("g2.intro")}
                speakLabel={t("common.listen")}
                homeLabel={t("common.home")}
                onHome={() => {}}
                progress={{ done: 1, current: 1 }}
                helper={<HelperButton icon={RotateCcw} label={tr("common.again")} />}
                action={
                  <Button size="xl" icon={ArrowRight} iconSide="right" lang={next.lang}>
                    {next.text}
                  </Button>
                }
              >
                <div className="w-[300px]">
                  <PackImage id="dhol_pepa" size="card" eager />
                </div>
              </PatientShell>
            </Frame>
          </Row>
        </Section>

        <Section title="BodyFigure">
          <p className="r-body mb-3 text-ink-soft">
            Game 2's figure, exactly as in the spec, about 440px tall. The overlay shows the invisible hit circles with their names.
            The figure faces the player, so the figure's left (larger x) is on the viewer's right.
          </p>
          <Row label="Debug overlay of the hit circles">
            <Toggle checked={showHits} onChange={setShowHits} label="Show hit areas" />
          </Row>
          <div className="flex justify-center rounded-l border border-line bg-surface p-4" data-body-figure-demo>
            <bodyGame.BodyFigure height={440} showHits={showHits} />
          </div>
        </Section>

        <Section title="Pictures">
          <Row label="PackImage: thumb, tile with label and romanised word, card, hero">
            <PackImage id="xorai" size="thumb" />
            <div className="w-[180px]">
              <PackImage id="japi" size="tile" showLabel showRoman />
            </div>
            <div className="w-[240px]">
              <PackImage id="pitha" size="card" />
            </div>
            <div className="w-[320px]">
              <PackImage id="tea_garden" size="hero" />
            </div>
          </Row>
          <Row label="IconTile and the MISSING box">
            <div className="w-[180px]">
              <IconTile icon={Ear} label={<span lang={tr("common.listen").lang}>{t("common.listen")}</span>} />
            </div>
            <div className="w-[180px]">
              <PackImage id="does_not_exist" />
            </div>
          </Row>
        </Section>

        <Section title="Card, Chip, Stat, EmptyState, StepHeader">
          <Row label="Chip: every variant">
            {CHIPS.map((v) => (
              <Chip key={v} variant={v}>
                {["positive", "warn", "info"].includes(v) ? v : undefined}
              </Chip>
            ))}
          </Row>
          <div className="grid gap-6 md:grid-cols-3">
            <Card>
              <div className="r-big">Card</div>
              <p className="r-body text-ink-soft">White, 1px line, 24px radius, soft shadow, 24px padding.</p>
            </Card>
            <Card>
              <Stat label="Stat label" value="5 of 7" delta="days played" />
            </Card>
            <Card>
              <StepHeader step={2} total={5} title="StepHeader" />
            </Card>
          </div>
          <Card className="mt-6">
            <EmptyState
              picture={<PackImage id="tea_cup" size="tile" />}
              title={<span lang={tr("a.empty").lang}>{t("a.empty")}</span>}
              body="EmptyState: picture, title, one sentence, optional action."
              action={
                <Button variant="secondary" icon={Plus}>
                  Action
                </Button>
              }
            />
          </Card>
        </Section>

        <Section title="Tabs, Toggle, Dialog, language toggle">
          <Row label="Tabs">
            <div className="w-full">
              <Tabs
                tabs={[
                  { id: "one", label: "Overview" },
                  { id: "two", label: "Domains" },
                  { id: "three", label: "Voice" },
                ]}
                value={tab}
                onChange={setTab}
              />
            </div>
          </Row>
          <div className="grid gap-2 md:grid-cols-3">
            <Toggle checked={toggle} onChange={setToggle} label="Toggle (press me)" description="One line of explanation." />
            <Toggle checked={false} onChange={() => {}} label="Off" description="Knob left, hollow track." />
            <Toggle checked onChange={() => {}} locked label="Locked on" description="Dashed track, cannot be changed." />
          </div>
          <Row label="Dialog and LangToggle">
            <Button variant="secondary" onPress={() => setDialog(true)} icon={Plus}>
              Open dialog
            </Button>
            <LangToggle />
          </Row>
          <Dialog
            open={dialog}
            title="Dialog"
            onClose={() => setDialog(false)}
            actions={
              <Button icon={Check} onPress={() => setDialog(false)}>
                Confirm
              </Button>
            }
          >
            Confirmations only, with large buttons and plain words. Never used in the patient area.
          </Dialog>
        </Section>

        <Section title="RoleShell">
          <Row label="Plain header (guardian, ASHA)">
            <Frame width={1120} height={300}>
              <RoleShell roleName={<span lang={tr("role.guardian").lang}>{t("role.guardian")}</span>} underHeader={<GamosaBorder />}>
                <Card>
                  <div className="r-big">Content, up to 1120px wide</div>
                </Card>
              </RoleShell>
            </Frame>
          </Row>
          <Row label="Clinic header (Brahmaputra blue)">
            <Frame width={1120} height={300}>
              <RoleShell tone="clinic" roleName={<span lang={tr("role.clinic").lang}>{t("role.clinic")}</span>}>
                <Card>
                  <div className="r-big">Content, up to 1120px wide</div>
                </Card>
              </RoleShell>
            </Frame>
          </Row>
        </Section>
      </main>
    </div>
  );
}
