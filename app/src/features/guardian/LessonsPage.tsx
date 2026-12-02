import { ArrowLeft, Check, Sun } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Card, Chip, IconTile, PackImage, RoleShell, SpeakSmall, iconByName } from "@/design";
import { db, demoNow, timeKey, useCurrentPatient, useLive } from "@/data";
import { useLang, useT } from "@/i18n";
import { usePack } from "@/pack";
import type { Lang, Lesson } from "@/pack/types";

// Care lessons for the family (01_BUILD_SPEC section 7.9; content from the pack doc section 8).
// Steps are written in English; where the pack-language text is still "TODO-AS" the English shows with a small note.

const TODO = "TODO-AS";

function useText() {
  const lang = useLang();
  return (r: Record<Lang, string>) => {
    const pending = lang === "as" && r.as === TODO;
    return { text: pending ? r.en : r[lang], lang: (pending ? "en" : lang) as Lang, pending };
  };
}

function LessonPicture({ lesson }: { lesson: Lesson }) {
  return lesson.picture.kind === "asset" ? <PackImage id={lesson.picture.id} size="tile" /> : <IconTile icon={iconByName(lesson.picture.icon)} />;
}

function useRead(patientId: string) {
  return useLive(async () => new Set((await db.lessonsRead.where("patientId").equals(patientId).toArray()).map((r) => r.lessonId)), [patientId]);
}

export function LessonsPage() {
  const pack = usePack();
  const lang = useLang();
  const navigate = useNavigate();
  const { tr } = useT();
  const { patientId } = useCurrentPatient();
  const read = useRead(patientId);
  const role = tr("role.guardian");
  const title = tr("g.learn.title");
  const readLabel = tr("l.read");
  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>}>
      <h1 lang={title.lang} className="mb-4 text-[28px] font-bold text-ink">
        {title.text}
      </h1>
      <div className="grid gap-5 sm:grid-cols-2" data-lessons={pack.lessons.length}>
        {pack.lessons.map((l) => (
          <button
            key={l.id}
            type="button"
            onClick={() => navigate(`/g/learn/${l.id}`)}
            data-lesson={l.id}
            className="press flex min-h-[56px] items-center gap-4 rounded-large border-2 border-ink bg-card p-4 text-left shadow-card"
          >
            <div className="w-24 shrink-0">
              <LessonPicture lesson={l} />
            </div>
            <span className="flex flex-1 flex-col gap-2">
              <span lang={lang} className="text-[20px] font-bold text-ink">
                {l.title[lang]}
              </span>
              {read?.has(l.id) && (
                <span data-read>
                  <Chip variant="positive" size="lg">
                    <span lang={readLabel.lang}>{readLabel.text}</span>
                  </Chip>
                </span>
              )}
            </span>
          </button>
        ))}
      </div>
    </RoleShell>
  );
}

export function LessonPage() {
  const pack = usePack();
  const lang = useLang();
  const navigate = useNavigate();
  const { id } = useParams();
  const { tr } = useT();
  const text = useText();
  const { patientId } = useCurrentPatient();
  const read = useRead(patientId);
  const lesson = pack.lessons.find((l) => l.id === id) ?? pack.lessons[0];
  const role = tr("role.guardian");
  const pendingNote = tr("l.pending");
  const isRead = read?.has(lesson.id);
  const tryToday = text(lesson.tryToday);

  const Pending = ({ show }: { show: boolean }) =>
    show ? (
      <span className="ml-2 inline-block align-middle" data-translation-pending>
        <Chip variant="info" size="lg">
          <span lang={pendingNote.lang}>{pendingNote.text}</span>
        </Chip>
      </span>
    ) : null;

  return (
    <RoleShell roleName={<span lang={role.lang}>{role.text}</span>}>
      <div className="mb-4">
        <Button size="lg" variant="quiet" icon={ArrowLeft} onPress={() => navigate("/g/learn")} lang={tr("g.lessons.all").lang}>
          {tr("g.lessons.all").text}
        </Button>
      </div>
      <div className="mb-6 flex items-center gap-5" data-lesson-page={lesson.id}>
        <div className="w-28 shrink-0">
          <LessonPicture lesson={lesson} />
        </div>
        <h1 lang={lang} className="text-[28px] font-bold text-ink">
          {lesson.title[lang]}
        </h1>
      </div>
      <div className="flex flex-col gap-4">
        {lesson.steps.map((s, i) => {
          const x = text(s);
          return (
            <Card key={i}>
              <div className="flex flex-wrap items-start gap-4" data-step-card>
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-primary text-[28px] font-bold text-primary-ink">{i + 1}</span>
                <p className="min-w-[220px] flex-1 text-[20px] text-ink">
                  <span lang={x.lang}>{x.text}</span>
                  <Pending show={x.pending} />
                </p>
                <SpeakSmall text={{ key: `lesson.${lesson.id}.${i + 1}`, text: x.text, lang: x.lang }} />
              </div>
            </Card>
          );
        })}
        <Card className="border-2 !border-accent bg-accent-soft">
          <div className="flex flex-wrap items-start gap-4">
            <Sun size={40} strokeWidth={2.5} className="shrink-0 text-ink" aria-hidden />
            <div className="min-w-[220px] flex-1">
              <h2 className="text-[22px] font-bold text-ink">
                <span lang={tr("l.tryToday").lang}>{tr("l.tryToday").text}</span>
              </h2>
              <p className="text-[20px] text-ink">
                <span lang={tryToday.lang}>{tryToday.text}</span>
                <Pending show={tryToday.pending} />
              </p>
            </div>
            <SpeakSmall text={{ key: `lesson.${lesson.id}.try`, text: tryToday.text, lang: tryToday.lang }} />
          </div>
        </Card>
        <div>
          {isRead ? (
            <Chip variant="positive" size="lg">
              <span lang={tr("l.read").lang}>{tr("l.read").text}</span>
            </Chip>
          ) : (
            <Button
              size="lg"
              icon={Check}
              onPress={() => db.lessonsRead.put({ patientId, lessonId: lesson.id, at: timeKey(demoNow()) })}
              lang={tr("l.markDone").lang}
            >
              {tr("l.markDone").text}
            </Button>
          )}
        </div>
      </div>
    </RoleShell>
  );
}
