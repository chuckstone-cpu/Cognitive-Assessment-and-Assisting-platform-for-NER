import { Footprints, HeartHandshake, Stethoscope, Tablet, type LucideIcon } from "lucide-react";
import { Link } from "react-router-dom";
import { AppMark, Chip, GamosaBorder, LangToggle, PackImage, PhotoCreditsButton, useOnline } from "@/design";
import { useConsent, useCurrentPatient } from "@/data";
import { useT } from "@/i18n";

// Role picker, the demo landing page (01_BUILD_SPEC section 7.1). A judge chooses whose device to look at.

interface RoleCard {
  icon: LucideIcon;
  title: string;
  sub: string;
  to: string;
}

function Card({ card }: { card: RoleCard }) {
  const { tr } = useT();
  const title = tr(card.title);
  const sub = tr(card.sub);
  return (
    <Link
      to={card.to}
      data-role-card={card.title}
      className="press flex min-h-[176px] flex-col items-start gap-3 rounded-large border-2 border-ink bg-card p-6 shadow-card"
    >
      <span className="flex h-16 w-16 items-center justify-center rounded-medium bg-accent-soft text-ink">
        <card.icon size={40} strokeWidth={2.5} aria-hidden />
      </span>
      <span lang={title.lang} className="text-[24px] font-bold leading-tight text-ink">
        {title.text}
      </span>
      <span lang={sub.lang} className="text-[18px] text-ink">
        {sub.text}
      </span>
    </Link>
  );
}

export function RolePickerPage() {
  const { tr } = useT();
  const online = useOnline();
  const { patientId } = useCurrentPatient();
  const { active: consentGiven } = useConsent(patientId);
  const tagline = tr("app.tagline");
  const disclaimer = tr("app.disclaimer");
  const demo = tr("ui.demoConsole");

  const cards: RoleCard[] = [
    { icon: Tablet, title: "role.patient", sub: "role.patient.sub", to: "/p" },
    { icon: HeartHandshake, title: "role.guardian", sub: "role.guardian.sub", to: consentGiven ? "/g" : "/g/onboarding" },
    { icon: Footprints, title: "role.asha", sub: "role.asha.sub", to: "/a" },
    { icon: Stethoscope, title: "role.clinic", sub: "role.clinic.sub", to: "/c" },
  ];

  return (
    <div className="min-h-screen bg-surface text-ink" data-role-picker>
      <GamosaBorder position="top" />
      <div className="mx-auto max-w-[1120px] px-4">
        <header className="relative flex flex-wrap items-center justify-center gap-4 py-4">
          <AppMark />
          <div className="md:absolute md:right-0 md:top-1/2 md:-translate-y-1/2">
            <div className="flex items-center gap-3">
              {!online && (
                <span data-offline>
                  <Chip variant="offline" size="lg" />
                </span>
              )}
              <LangToggle />
            </div>
          </div>
        </header>

        <figure>
          <PackImage id="tea_garden" size="hero" height={320} eager />
          <figcaption className="py-3 text-center">
            <span lang={tagline.lang} className="text-[24px] font-semibold text-ink">
              {tagline.text}
            </span>
          </figcaption>
        </figure>

        <nav className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <Card key={card.title} card={card} />
          ))}
        </nav>

        <footer className="flex flex-wrap items-center gap-x-6 gap-y-2 py-6">
          <PhotoCreditsButton />
          <Link to="/dev/console" lang={demo.lang} className="r-body font-bold text-info underline">
            {demo.text}
          </Link>
          <p lang={disclaimer.lang} className="r-body text-ink">
            {disclaimer.text}
          </p>
        </footer>
      </div>
    </div>
  );
}
