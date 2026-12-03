import { ArrowLeft, ArrowRight, Images, Mic } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { startListening } from "@/audio/microphone";
import { useNavigate, useSearchParams } from "react-router-dom";
import { BigChoice, Button, PackImage, PatientScreen, useContentHeight, useNarrowScreen, usePatientPrefs, useViewportWidth } from "@/design";
import { db, demoNow, demoToday, saveAcoustic, timeKey, useConsent, useCurrentPatient, useDemoStore, useLive, voiceAllowed, type FamilyPhotoRow } from "@/data";
import { useLang, useSpeak, useT, type Translated } from "@/i18n";
import { usePack } from "@/pack";

// Memory album (01_BUILD_SPEC section 7.5): calm, failure-free looking at familiar things.
// No question here has a right answer, and nothing is scored.

type Picture = { kind: "asset"; id: string } | { kind: "family"; photo: FamilyPhotoRow; url: string };

interface AlbumView {
  key: string;
  cover: Picture;
  pictures: Picture[];
}

const FAMILY = "album.family";
const PER_PAGE = 4; // rule L4 (two with the guardian's "larger pictures" setting, S2)

/** Object URLs for the family photos kept on this tablet, released when they change. */
function useFamilyPictures(photos: FamilyPhotoRow[] | undefined): Picture[] {
  const pictures = useMemo(
    () => (photos ?? []).map((photo): Picture => ({ kind: "family", photo, url: URL.createObjectURL(photo.blob) })),
    [photos],
  );
  useEffect(() => () => pictures.forEach((p) => p.kind === "family" && URL.revokeObjectURL(p.url)), [pictures]);
  return pictures;
}

function BigPicture({ picture, height }: { picture: Picture; height: number }) {
  const pack = usePack();
  if (picture.kind === "family") {
    return (
      <div style={{ height, width: (height * 4) / 3 }} className="overflow-hidden rounded-medium border border-line bg-card">
        <img src={picture.url} alt={picture.photo.name} draggable={false} className="h-full w-full object-cover" />
      </div>
    );
  }
  // Pictures with a quality note (small subject or low resolution) are shown square, never large (pack rule 6).
  const small = !!pack.assets[picture.id]?.quality_note;
  return (
    <div style={{ width: small ? height : (height * 4) / 3 }}>
      <PackImage id={picture.id} size={small ? "tile" : "card"} height={height} eager />
    </div>
  );
}

export function AlbumPage() {
  const pack = usePack();
  const lang = useLang();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { tr } = useT();
  const { sayText, stop } = useSpeak();
  const { patientId } = useCurrentPatient();
  const photos = useLive(() => db.familyPhotos.where("patientId").equals(patientId).sortBy("addedAt"), [patientId]);
  const family = useFamilyPictures(photos);
  const avail = useContentHeight();
  const narrow = useNarrowScreen();
  const width = useViewportWidth();
  const [listening, setListening] = useState(false);
  const [page, setPage] = useState(0);
  const prefs = usePatientPrefs();
  const consent = useConsent(patientId);
  const micSwitch = useDemoStore((s) => s.engines.mic);
  const voiceConsent = voiceAllowed(consent.latest) && !prefs.noCameraMic && micSwitch;
  const micStatus = useRef<string>("off");

  // Talk (task B3): while the button is on, and only with voice consent, the voice is measured. When it goes
  // off (or the picture changes, or the screen closes) the numbers are saved; there is no recording.
  useEffect(() => {
    if (!listening || !voiceConsent) return;
    let stopped = false;
    let stopNow: (() => void) | null = null;
    // A tick later, so React's development set-up-and-tear-down check never asks for the microphone.
    const begin = window.setTimeout(
      () =>
        void startListening({ voiceConsent }).then(({ status, listener }) => {
          micStatus.current = status;
          if (!listener) return;
          stopNow = () => {
            const features = listener.stop();
            if (features) {
              const at = timeKey(demoNow());
              void saveAcoustic({
                id: `album-${patientId}-${at}-${Math.random().toString(36).slice(2, 7)}`,
                sessionId: `album-${demoToday()}`,
                patientId,
                date: demoToday(),
                source: "album",
                features,
              });
            }
          };
          if (stopped) stopNow();
        }),
      0,
    );
    return () => {
      stopped = true;
      window.clearTimeout(begin);
      stopNow?.();
    };
  }, [listening, voiceConsent, patientId]);

  const albums: AlbumView[] = useMemo(() => {
    const list: AlbumView[] = pack.albums.map((a) => ({
      key: a.key,
      cover: { kind: "asset", id: a.cover },
      pictures: a.pictures.map((id): Picture => ({ kind: "asset", id })),
    }));
    // "My family" appears only when the guardian has added photos.
    if (family.length) list.push({ key: FAMILY, cover: family[0], pictures: family });
    return list;
  }, [pack.albums, family]);

  const openKey = params.get("album");
  const index = Number(params.get("i") ?? 0);
  const album = albums.find((a) => a.key === openKey);

  const label = (p: Picture): Translated =>
    p.kind === "family"
      ? { text: p.photo.name, lang: "en" }
      : lang === "as"
        ? { text: pack.assets[p.id].label_as, lang: "as" }
        : { text: pack.assets[p.id].label_en, lang: "en" };

  const go = (album: string | null, i = 0) => {
    stop();
    setListening(false);
    setParams(album ? { album, i: String(i) } : {}, { replace: true });
  };

  // In the viewer, say the picture's word and the gentle prompt.
  const picture = album ? album.pictures[((index % album.pictures.length) + album.pictures.length) % album.pictures.length] : null;
  const promptKey = index % 2 === 0 ? "album.prompt.remember" : "album.prompt.tell";
  const prompt = tr(promptKey);
  useEffect(() => {
    if (!picture) return;
    const l = label(picture);
    sayText(picture.kind === "asset" ? `album.${picture.id}` : "album.family", `${l.text}। ${prompt.text}`, prompt.lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openKey, index, lang]);

  if (photos === undefined) return <div className="fixed inset-0 bg-surface" />;

  if (album && picture) {
    const pictureHeight = narrow ? Math.max(150, Math.min(Math.floor((width - 64) * 0.75), avail - 42 - 300)) : Math.max(150, avail - 42);
    const n = album.pictures.length;
    const l = label(picture);
    const prev = tr("common.back");
    const next = tr("common.next");
    const talk = tr("album.talk");
    const back = tr("p.album");
    return (
      <PatientScreen
        screenKey={`album-${album.key}-${index}`}
        instructionText={prompt}
        speakKey={promptKey}
        speakOnArrival={false}
        onHome={() => navigate("/p")}
        action={
          <Button size="xl" icon={Images} lang={back.lang} onPress={() => go(null)}>
            {back.text}
          </Button>
        }
      >
        {(() => {
          const prevButton = (
            <Button size="xl" variant="secondary" icon={ArrowLeft} lang={prev.lang} onPress={() => go(album.key, (index - 1 + n) % n)}>
              {prev.text}
            </Button>
          );
          const nextButton = (
            <Button size="xl" variant="secondary" icon={ArrowRight} iconSide="right" lang={next.lang} onPress={() => go(album.key, (index + 1) % n)}>
              {next.text}
            </Button>
          );
          // With voice consent the Talk button measures the voice (numbers only); without it, it only animates.
          const talkButton = !prefs.noCameraMic && (
            <Button size="xl" variant="secondary" icon={Mic} lang={talk.lang} onPress={() => setListening((v) => !v)} className={listening ? "speaking" : ""}>
              {talk.text}
            </Button>
          );
          const figure = (
            <figure className="flex flex-col items-center">
              <BigPicture picture={picture} height={pictureHeight} />
              <figcaption lang={l.lang} className="p-label mt-1 text-ink">
                {l.text}
              </figcaption>
            </figure>
          );
          const attrs = { "data-screen": "album-view", "data-album": album.key, "data-picture": picture.kind === "asset" ? picture.id : "family" };
          // Upright screens (rule L10): the picture first, then the buttons together underneath it.
          return narrow ? (
            <div {...attrs} className="flex flex-col items-center gap-6">
              {figure}
              <div className="flex items-center justify-center gap-6">
                {prevButton}
                {nextButton}
                {talkButton}
              </div>
            </div>
          ) : (
            <div {...attrs} className="flex items-center justify-center gap-8">
              {prevButton}
              {figure}
              <div className="flex flex-col gap-6">
                {nextButton}
                {talkButton}
              </div>
            </div>
          );
        })()}
      </PatientScreen>
    );
  }

  const perPage = prefs.largerPictures ? 2 : PER_PAGE;
  const pages = Math.max(1, Math.ceil(albums.length / perPage));
  const shown = albums.slice(page * perPage, page * perPage + perPage);
  const next = tr("common.next");
  return (
    <PatientScreen
      screenKey={`albums-${page}`}
      instruction="p.album"
      onHome={() => navigate("/p")}
      action={
        pages > 1 ? (
          <Button size="xl" icon={ArrowRight} iconSide="right" lang={next.lang} onPress={() => setPage((p) => (p + 1) % pages)}>
            {next.text}
          </Button>
        ) : undefined
      }
    >
      <div data-screen="album-list" data-albums={albums.map((a) => a.key).join(",")} className="flex items-start justify-center gap-8">
        {shown.map((a) => (
          <div key={a.key} className="contents" data-album-cover={a.key}>
            <BigChoice
              assetId={a.cover.kind === "asset" ? a.cover.id : undefined}
              imageSrc={a.cover.kind === "family" ? a.cover.url : undefined}
              label={tr(a.key)}
              onPress={() => go(a.key, 0)}
            />
          </div>
        ))}
      </div>
    </PatientScreen>
  );
}
