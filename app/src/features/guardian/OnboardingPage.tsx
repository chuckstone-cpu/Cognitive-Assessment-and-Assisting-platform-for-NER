import { ArrowLeft, ArrowRight, Camera, Check, Eraser, Gamepad2, Mic, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Button, Card, Chip, Field, RoleShell, Select, SpeakSmall, StepHeader, TextInput, Toggle } from "@/design";
import { DEFAULT_SCOPES, grantConsent, mockAbhaNumber, useCurrentPatient, type ConsentScopes } from "@/data";
import { useLang, useT } from "@/i18n";
import { usePack } from "@/pack";

// Guardian onboarding and consent (01_BUILD_SPEC section 7.6). Five steps. Nothing is written to the database
// until "I give consent" on step 5; the fields are pre-filled from what the tablet already knows, for the demo.

const RELATIONSHIPS = ["son", "daughter", "daughterInLaw", "sonInLaw", "spouse", "grandchild", "sibling", "otherRelative", "guardian"];
const SCOPE_KEYS: (keyof ConsentScopes)[] = ["games", "voice", "camera", "share", "research"];

interface Form {
  guardianName: string;
  relationship: string;
  mobile: string;
  patientName: string;
  birthYear: string;
  sex: string;
  village: string;
  district: string;
  schooling: "" | "0" | "1-6" | "7+";
  language: string;
  hearing: boolean;
  sight: boolean;
  abha: string;
  scopes: ConsentScopes;
  typedName: string;
  otp: string;
}

function Tr({ k, className }: { k: string; className?: string }) {
  const { tr } = useT();
  const t = tr(k);
  return (
    <span lang={t.lang} className={className}>
      {t.text}
    </span>
  );
}

/** A finger signature (canvas). Only whether it was signed is kept; the drawing is never stored. */
function SignaturePad({ onInk }: { onInk: (has: boolean) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const pos = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * canvas.current!.width, y: ((e.clientY - r.top) / r.height) * canvas.current!.height };
  };
  const ctx = () => {
    const c = canvas.current!.getContext("2d")!;
    c.lineWidth = 4;
    c.lineCap = "round";
    c.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--c-ink").trim();
    return c;
  };
  const clear = () => {
    const c = canvas.current!;
    c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
    onInk(false);
  };
  const { tr } = useT();
  const clearLabel = tr("f.clear");
  return (
    <div className="flex flex-col gap-2">
      <canvas
        ref={canvas}
        width={900}
        height={220}
        data-signature
        className="h-[180px] w-full touch-none rounded-medium border-2 border-dashed border-ink bg-card"
        onPointerDown={(e) => {
          drawing.current = true;
          canvas.current!.setPointerCapture(e.pointerId);
          const p = pos(e);
          const c = ctx();
          c.beginPath();
          c.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const p = pos(e);
          const c = ctx();
          c.lineTo(p.x, p.y);
          c.stroke();
          onInk(true);
        }}
        onPointerUp={() => (drawing.current = false)}
      />
      <div>
        <Button size="lg" variant="secondary" icon={Eraser} onPress={clear} lang={clearLabel.lang}>
          {clearLabel.text}
        </Button>
      </div>
    </div>
  );
}

export function OnboardingPage() {
  const pack = usePack();
  const lang = useLang();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { t, tr } = useT();
  const { patientId, patient, guardian } = useCurrentPatient();
  const [step, setStep] = useState(Math.min(5, Math.max(1, Number(params.get("step") ?? 1))));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [signed, setSigned] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Form | null>(null);

  // Pre-fill once the tablet's records have loaded.
  useEffect(() => {
    if (form || patient === undefined || guardian === undefined) return;
    const rel = guardian?.relationship.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()) ?? "";
    setForm({
      guardianName: guardian?.name ?? "",
      relationship: RELATIONSHIPS.includes(rel) ? rel : "",
      mobile: (guardian?.phone ?? "").replace(/\D/g, ""),
      patientName: patient?.name[lang] ?? "",
      birthYear: patient ? String(patient.birthYear) : "",
      sex: patient?.sex ?? "",
      village: patient?.village ?? "",
      district: pack.districts.find((d) => d.startsWith(patient?.district ?? "\u0000")) ?? "",
      schooling: patient ? (patient.schooling === "7+" ? "7+" : "1-6") : "",
      language: "as",
      hearing: false,
      sight: false,
      abha: patient?.abha ?? "",
      scopes: { ...DEFAULT_SCOPES },
      typedName: "",
      otp: "",
    });
  }, [form, patient, guardian, lang, pack.districts]);

  if (!form) return <RoleShell roleName={<Tr k="role.guardian" />}>{null}</RoleShell>;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const req = (v: string) => (v.trim() ? "" : t("v.required"));

  const validate = (s: number): Record<string, string> => {
    const e: Record<string, string> = {};
    const put = (k: string, msg: string) => msg && (e[k] = msg);
    if (s === 1) {
      put("guardianName", req(form.guardianName));
      put("relationship", req(form.relationship));
      put("mobile", /^\d{10}$/.test(form.mobile) ? "" : t("v.mobile"));
    }
    if (s === 2) {
      put("patientName", req(form.patientName));
      put("birthYear", req(form.birthYear));
      put("district", req(form.district));
      put("schooling", req(form.schooling));
    }
    if (s === 5) {
      put("signature", signed || form.typedName.trim() ? "" : t("v.sign"));
      put("otp", /^\d{6}$/.test(form.otp) ? "" : t("v.otp"));
    }
    return e;
  };

  const next = () => {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => Math.min(5, s + 1));
  };

  const confirm = async () => {
    const e = validate(5);
    setErrors(e);
    if (Object.keys(e).length || saving) return;
    setSaving(true);
    const birthYear = Number(form.birthYear);
    await grantConsent({
      patientId,
      guardian: {
        id: guardian?.id ?? `guardian-${patientId}`,
        patientId,
        name: form.guardianName.trim(),
        relationship: form.relationship,
        phone: form.mobile,
      },
      patientUpdates: {
        name: { ...(patient?.name ?? { as: "", en: "" }), [lang]: form.patientName.trim() },
        birthYear,
        age: new Date().getFullYear() - birthYear,
        sex: form.sex === "male" ? "male" : "female",
        village: form.village.trim(),
        district: form.district,
        schooling: form.schooling === "7+" ? "7+" : "0-6",
        schoolingYears: form.schooling || undefined,
        preferredLanguage: form.language,
        hearingNote: form.hearing,
        sightNote: form.sight,
        abha: form.abha,
      },
      scopes: form.scopes,
      signature: signed ? "drawn" : "typed",
      signedName: form.typedName.trim() || form.guardianName.trim(),
    });
    navigate("/g");
  };

  const titles = ["onb.step1", "onb.step2", "onb.step3", "onb.step4", "onb.step5"];
  const opt = (keys: string[], prefix: string) => keys.map((k) => ({ value: k, label: t(`${prefix}.${k}`), lang: tr(`${prefix}.${k}`).lang }));
  const years = Array.from({ length: 50 }, (_, i) => String(new Date().getFullYear() - 55 - i));
  const err = (k: string) => (errors[k] ? <span lang={tr("v.required").lang}>{errors[k]}</span> : undefined);

  let body: ReactNode;
  if (step === 1) {
    body = (
      <div className="flex flex-col gap-5">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <p className="max-w-2xl text-[18px] text-ink">
              <Tr k="consent.why" />
            </p>
            <SpeakSmall textKey="consent.why" />
          </div>
        </Card>
        <Field id="guardianName" label={<Tr k="f.name" />} error={err("guardianName")}>
          <TextInput id="guardianName" autoComplete="name" value={form.guardianName} onChange={(e) => set("guardianName", e.target.value)} />
        </Field>
        <Field id="relationship" label={<Tr k="f.relationship" />} error={err("relationship")}>
          <Select id="relationship" value={form.relationship} onChange={(e) => set("relationship", e.target.value)} placeholder={t("f.choose")} options={opt(RELATIONSHIPS, "rel")} />
        </Field>
        <Field id="mobile" label={<Tr k="f.mobile" />} error={err("mobile")}>
          <TextInput
            id="mobile"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={form.mobile}
            onChange={(e) => set("mobile", e.target.value.replace(/\D/g, "").slice(0, 10))}
          />
        </Field>
      </div>
    );
  } else if (step === 2) {
    body = (
      <div className="grid gap-5 md:grid-cols-2">
        <Field id="patientName" label={<Tr k="f.patientName" />} error={err("patientName")}>
          <TextInput id="patientName" lang={lang} value={form.patientName} onChange={(e) => set("patientName", e.target.value)} />
        </Field>
        <Field id="birthYear" label={<Tr k="f.birthYear" />} error={err("birthYear")}>
          <Select id="birthYear" value={form.birthYear} onChange={(e) => set("birthYear", e.target.value)} placeholder={t("f.choose")} options={years.map((y) => ({ value: y, label: y }))} />
        </Field>
        <Field id="sex" label={<Tr k="f.sex" />}>
          <Select id="sex" value={form.sex} onChange={(e) => set("sex", e.target.value)} placeholder={t("f.choose")} options={opt(["female", "male", "other"], "sex")} />
        </Field>
        <Field id="village" label={<Tr k="f.village" />}>
          <TextInput id="village" value={form.village} onChange={(e) => set("village", e.target.value)} />
        </Field>
        <Field id="district" label={<Tr k="f.district" />} error={err("district")}>
          <Select id="district" value={form.district} onChange={(e) => set("district", e.target.value)} placeholder={t("f.choose")} options={pack.districts.map((d) => ({ value: d, label: d }))} />
        </Field>
        <Field id="schooling" label={<Tr k="f.schooling" />} error={err("schooling")}>
          <Select
            id="schooling"
            value={form.schooling}
            onChange={(e) => set("schooling", e.target.value as Form["schooling"])}
            placeholder={t("f.choose")}
            options={[
              { value: "0", label: t("school.none") },
              { value: "1-6", label: t("school.some") },
              { value: "7+", label: t("school.more") },
            ]}
          />
        </Field>
        <Field id="language" label={<Tr k="f.language" />}>
          <Select
            id="language"
            value={form.language}
            onChange={(e) => set("language", e.target.value)}
            options={[
              { value: "as", label: pack.strings["lang.as"].as, lang: "as" },
              { value: "en", label: "English", lang: "en" },
              { value: "other", label: t("lang.other") },
            ]}
          />
        </Field>
        <div className="flex flex-col gap-1">
          <Toggle checked={form.hearing} onChange={(v) => set("hearing", v)} label={<Tr k="f.hearing" />} />
          <Toggle checked={form.sight} onChange={(v) => set("sight", v)} label={<Tr k="f.sight" />} />
        </div>
        <div className="md:col-span-2">
          <Field id="abha" label={<Tr k="f.abha" />}>
            <div className="flex flex-wrap items-center gap-4">
              <Button size="lg" variant="secondary" icon={Sparkles} onPress={() => set("abha", mockAbhaNumber())} lang={tr("f.abhaCreate").lang}>
                {t("f.abhaCreate")}
              </Button>
              <Chip variant="simulated" size="lg" title="Made on this tablet in the right format. No call to the National Health Authority." />
            </div>
            <label htmlFor="abha" className="mt-2 text-[18px] text-ink">
              <Tr k="f.abhaType" />
            </label>
            <TextInput id="abha" inputMode="numeric" placeholder="NN-NNNN-NNNN-NNNN" value={form.abha} onChange={(e) => set("abha", e.target.value)} />
          </Field>
        </div>
      </div>
    );
  } else if (step === 3) {
    const rows = [
      { icon: Gamepad2, key: "does.games" },
      { icon: Mic, key: "does.voice" },
      { icon: Camera, key: "does.camera" },
      { icon: Send, key: "does.share" },
    ];
    body = (
      <div className="flex flex-col gap-4">
        {rows.map((r) => (
          <Card key={r.key}>
            <div className="flex flex-wrap items-center gap-4" data-does={r.key}>
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-medium bg-accent-soft text-ink">
                <r.icon size={36} strokeWidth={2.5} aria-hidden />
              </span>
              <p className="min-w-0 flex-1 text-[18px] text-ink">
                <Tr k={r.key} />
              </p>
              <SpeakSmall textKey={r.key} />
            </div>
          </Card>
        ))}
      </div>
    );
  } else if (step === 4) {
    body = (
      <div className="flex flex-col gap-3">
        {SCOPE_KEYS.map((k) => (
          <Card key={k}>
            <Toggle
              checked={form.scopes[k]}
              locked={k === "games"}
              onChange={(v) => set("scopes", { ...form.scopes, [k]: v })}
              label={<Tr k={`consent.${k}`} />}
              description={<Tr k={`consent.${k}.why`} />}
            />
          </Card>
        ))}
        <p className="flex items-center gap-2 text-[20px] font-bold text-ink" data-no-aadhaar>
          <Check size={24} strokeWidth={3} aria-hidden />
          <Tr k="consent.noAadhaar" />
        </p>
      </div>
    );
  } else {
    const row = (label: ReactNode, value: ReactNode, key?: string) => (
      <div key={key} className="flex flex-wrap gap-x-3 border-b border-line py-2 text-[18px]">
        <span className="min-w-[220px] font-bold text-ink">{label}</span>
        <span className="text-ink">{value}</span>
      </div>
    );
    body = (
      <div className="flex flex-col gap-5">
        <Card>
          <h2 className="mb-2 text-[22px] font-bold text-ink">
            <Tr k="sum.you" />
          </h2>
          {row(<Tr k="f.name" />, form.guardianName)}
          {row(<Tr k="f.relationship" />, t(`rel.${form.relationship}`))}
          {row(<Tr k="f.mobile" />, form.mobile)}
          <h2 className="mb-2 mt-5 text-[22px] font-bold text-ink">
            <Tr k="sum.them" />
          </h2>
          {row(<Tr k="f.patientName" />, form.patientName)}
          {row(<Tr k="f.district" />, form.district)}
          {row(<Tr k="f.abha" />, form.abha || "-")}
          <h2 className="mb-2 mt-5 text-[22px] font-bold text-ink">
            <Tr k="sum.choices" />
          </h2>
          {SCOPE_KEYS.map((k) => row(<Tr k={`consent.${k}`} />, <Tr k={form.scopes[k] ? "on" : "off"} />, k))}
        </Card>
        <Field id="signature" label={<Tr k="f.signature" />} error={err("signature")}>
          <SignaturePad onInk={setSigned} />
        </Field>
        <Field id="typedName" label={<Tr k="f.typeName" />}>
          <TextInput id="typedName" value={form.typedName} onChange={(e) => set("typedName", e.target.value)} />
        </Field>
        <Field id="otp" label={<Tr k="f.otp" />} error={err("otp")}>
          <div className="flex flex-wrap items-center gap-4">
            <TextInput id="otp" inputMode="numeric" maxLength={6} className="!w-48" value={form.otp} onChange={(e) => set("otp", e.target.value.replace(/\D/g, "").slice(0, 6))} />
            <Chip variant="simulated" size="lg" title="No message is sent. Any 6 digits are accepted in the demo." />
          </div>
          <p className="text-[18px] text-ink">
            <Tr k="f.otpHint" />
          </p>
        </Field>
      </div>
    );
  }

  const back = tr("common.back");
  const cont = tr("common.continue");
  const agree = tr("consent.confirm");
  return (
    <RoleShell roleName={<Tr k="role.guardian" />}>
      <div className="flex flex-col gap-6" data-onboarding-step={step}>
        <StepHeader step={step} total={5} title={<Tr k={titles[step - 1]} />} />
        <p className="text-[18px] text-ink">
          <Tr k="onb.nothingYet" />
        </p>
        {body}
        <div className="flex flex-wrap justify-between gap-4 border-t border-line pt-5">
          {step > 1 ? (
            <Button size="lg" variant="secondary" icon={ArrowLeft} lang={back.lang} onPress={() => setStep((s) => s - 1)}>
              {back.text}
            </Button>
          ) : (
            <span />
          )}
          {step < 5 ? (
            <Button size="lg" icon={ArrowRight} iconSide="right" lang={cont.lang} onPress={next}>
              {cont.text}
            </Button>
          ) : (
            <Button size="lg" icon={Check} lang={agree.lang} onPress={confirm}>
              {agree.text}
            </Button>
          )}
        </div>
      </div>
    </RoleShell>
  );
}
