import { Link } from "react-router-dom";
import { Card, GamosaBorder, LangToggle } from "@/design";
import { useT } from "@/i18n";

// Demo console placeholder. The real console (reset, seed, current patient, time travel, voice status,
// what is simulated) is task A4.
export function ConsolePage() {
  const { tr } = useT();
  const title = tr("ui.demoConsole");
  const note = tr("ui.placeholder", { task: "A4" });
  const back = tr("ui.backToStart");
  return (
    <div className="min-h-screen bg-surface text-ink">
      <GamosaBorder />
      <main className="mx-auto max-w-[1120px] px-4 py-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-4">
          <h1 lang={title.lang} className="r-title">
            {title.text}
          </h1>
          <LangToggle />
        </div>
        <Card>
          <p lang={note.lang} className="text-[18px]" data-placeholder="A4">
            {note.text}
          </p>
          <Link to="/" lang={back.lang} className="mt-3 inline-block text-[18px] font-bold text-info underline">
            {back.text}
          </Link>
        </Card>
      </main>
    </div>
  );
}
