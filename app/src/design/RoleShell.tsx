import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { useT } from "@/i18n";
import { usePack } from "@/pack";
import { AppMark } from "./brand";
import { Chip } from "./basics";
import { LangToggle } from "./controls";
import { useOnline } from "./useOnline";

interface RoleShellProps {
  roleName: ReactNode;
  /** The clinic header is Brahmaputra blue; the others are plain. */
  tone?: "plain" | "clinic";
  /** Rendered directly under the header (the guardian home puts the gamosa border here). */
  underHeader?: ReactNode;
  /** Phone-first column for the ASHA area. */
  narrow?: boolean;
  /** Extra footer items before the Demo link (the guardian home puts Photo credits here). */
  footerExtra?: ReactNode;
  children: ReactNode;
}

/** Page frame for the guardian, ASHA and clinic areas: role name, pack name, language toggle, content up to 1120px. */
export function RoleShell({ roleName, tone = "plain", underHeader, narrow, footerExtra, children }: RoleShellProps) {
  const pack = usePack();
  const { tr, lang } = useT();
  const demo = tr("ui.demo");
  const clinic = tone === "clinic";
  const online = useOnline();
  return (
    <div className="flex min-h-screen flex-col bg-surface text-ink" data-role-shell>
      <header className={clinic ? "bg-info text-primary-ink" : "border-b border-line bg-card"}>
        <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
          <AppMark size={40} wordmark={false} />
          <div className="min-w-0 flex-1">
            <div className="r-big">{roleName}</div>
            <div lang={lang} className={`text-[18px] ${clinic ? "" : "text-ink-soft"}`}>
              {pack.name[lang]}
            </div>
          </div>
          {!online && (
            <span data-offline>
              <Chip variant="offline" size="lg" />
            </span>
          )}
          <LangToggle />
        </div>
      </header>
      {underHeader}
      <main className={`mx-auto w-full flex-1 px-4 py-6 ${narrow ? "max-w-[520px]" : "max-w-[1120px]"}`}>{children}</main>
      <footer className="mx-auto flex w-full max-w-[1120px] flex-wrap items-center gap-6 px-4 py-4">
        {footerExtra}
        <Link to="/dev/console" lang={demo.lang} className="inline-flex min-h-[56px] items-center px-2 text-[18px] font-bold text-ink underline">
          {demo.text}
        </Link>
      </footer>
    </div>
  );
}
