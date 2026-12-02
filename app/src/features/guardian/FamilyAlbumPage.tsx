import { ImagePlus, Save, Trash2, Users, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, EmptyState, Field, RoleShell, Select, TextInput } from "@/design";
import { db, demoNow, timeKey, useCurrentPatient, useLive } from "@/data";
import { useT } from "@/i18n";

// Manage the family album (01_BUILD_SPEC section 7.8). Photos stay on this tablet (as blobs in the local
// database) and appear in the patient's "My family" album. Nothing is seeded: no fake family portraits.

const RELATIONSHIPS = ["son", "daughter", "daughterInLaw", "sonInLaw", "spouse", "grandchild", "sibling", "otherRelative"];

export function FamilyAlbumPage() {
  const { t, tr } = useT();
  const { patientId } = useCurrentPatient();
  const photos = useLive(() => db.familyPhotos.where("patientId").equals(patientId).sortBy("addedAt"), [patientId]);
  const urls = useMemo(() => new Map((photos ?? []).map((p) => [p.id, URL.createObjectURL(p.blob)])), [photos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const fileInput = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState<{ file: File; url: string } | null>(null);
  const [who, setWho] = useState("");
  const [relationship, setRelationship] = useState("");
  const [error, setError] = useState(false);
  const role = tr("role.guardian");
  const title = tr("g.album.title");

  const pick = (f: File | undefined) => {
    if (!f) return;
    setDraft({ file: f, url: URL.createObjectURL(f) });
    setWho("");
    setRelationship("");
    setError(false);
  };
  const cancel = () => {
    if (draft) URL.revokeObjectURL(draft.url);
    setDraft(null);
  };
  const save = async () => {
    if (!draft) return;
    if (!who.trim()) {
      setError(true);
      return;
    }
    await db.familyPhotos.add({
      id: `photo-${Date.now()}`,
      patientId,
      name: who.trim(),
      relationship: relationship || "otherRelative",
      blob: draft.file,
      addedAt: timeKey(demoNow()),
    });
    cancel();
  };

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
        <h1 lang={title.lang} className="text-[28px] font-bold text-ink">
          {title.text}
        </h1>
        <Button size="lg" icon={ImagePlus} onPress={() => fileInput.current?.click()} lang={tr("ga.add").lang}>
          {t("ga.add")}
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          data-photo-input
          onChange={(e) => {
            pick(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>

      {draft && (
        <Card className="mb-6">
          <div className="flex flex-wrap gap-6" data-photo-draft>
            <img src={draft.url} alt="" className="h-48 w-48 rounded-medium border border-line object-cover" />
            <div className="flex min-w-[260px] flex-1 flex-col gap-4">
              <Field id="who" label={<span lang={tr("ga.who").lang}>{t("ga.who")}</span>} error={error ? <span lang={tr("v.required").lang}>{t("v.required")}</span> : undefined}>
                <TextInput id="who" value={who} onChange={(e) => setWho(e.target.value)} />
              </Field>
              <Field id="photoRelationship" label={<span lang={tr("ga.relationship").lang}>{t("ga.relationship")}</span>}>
                <Select
                  id="photoRelationship"
                  value={relationship}
                  onChange={(e) => setRelationship(e.target.value)}
                  placeholder={t("f.choose")}
                  options={RELATIONSHIPS.map((r) => ({ value: r, label: t(`rel.${r}`) }))}
                />
              </Field>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" icon={Save} onPress={save} lang={tr("ga.save").lang}>
                  {t("ga.save")}
                </Button>
                <Button size="lg" variant="secondary" icon={X} onPress={cancel} lang={tr("ga.cancel").lang}>
                  {t("ga.cancel")}
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {photos && photos.length === 0 && !draft && (
        <Card>
          <EmptyState
            picture={
              <div className="flex aspect-square items-center justify-center rounded-medium bg-accent-soft text-ink">
                <Users size={80} strokeWidth={2.5} aria-hidden />
              </div>
            }
            title={<span lang={tr("g.album.none").lang} className="text-[22px]">{t("g.album.none")}</span>}
            body={<span lang={tr("ga.empty").lang} className="text-[18px] text-ink">{t("ga.empty")}</span>}
          />
        </Card>
      )}

      <div className="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-6" data-family-photos={photos?.length ?? 0}>
        {(photos ?? []).map((p) => (
          <Card key={p.id} className="!p-3">
            <img src={urls.get(p.id)} alt={p.name} className="aspect-square w-full rounded-medium border border-line object-cover" />
            <p className="mt-2 text-[20px] font-bold text-ink">{p.name}</p>
            <p className="text-[18px] text-ink">{t(`rel.${p.relationship}`)}</p>
            <div className="mt-2">
              <Button size="lg" variant="secondary" icon={Trash2} onPress={() => db.familyPhotos.delete(p.id)} lang={tr("ga.remove").lang}>
                {t("ga.remove")}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </RoleShell>
  );
}
