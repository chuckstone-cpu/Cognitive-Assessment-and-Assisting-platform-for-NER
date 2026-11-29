import { Link } from "react-router-dom";
import { Card, GamosaBorder, PhotoCreditsButton, RoleShell } from "@/design";
import { useT } from "@/i18n";

// Task A3 placeholders for the family, ASHA and clinic areas: the right shell, the screen title and
// the task that builds the real screen. Tasks A13 to A16 replace them.

export type Role = "guardian" | "asha" | "clinic";

interface RolePlaceholderProps {
  role: Role;
  /** Pack string key for the screen title. */
  title: string;
  /** The task in 03_TASKS.md that builds this screen. */
  task: string;
  /** Guardian home only: gamosa border under the header and Photo credits in the footer (spec 6.4, 6.5). */
  guardianHome?: boolean;
}

const ROLE_KEY: Record<Role, string> = { guardian: "role.guardian", asha: "role.asha", clinic: "role.clinic" };

export function RolePlaceholder({ role, title, task, guardianHome }: RolePlaceholderProps) {
  const { tr } = useT();
  const roleName = tr(ROLE_KEY[role]);
  const heading = tr(title);
  const note = tr("ui.placeholder", { task });
  return (
    <RoleShell
      roleName={<span lang={roleName.lang}>{roleName.text}</span>}
      tone={role === "clinic" ? "clinic" : "plain"}
      narrow={role === "asha"}
      underHeader={guardianHome ? <GamosaBorder /> : undefined}
      footerExtra={guardianHome ? <PhotoCreditsButton /> : undefined}
    >
      <Card>
        <h1 lang={heading.lang} className="text-[28px] font-bold text-ink" data-placeholder={task}>
          {heading.text}
        </h1>
        <p lang={note.lang} className="mt-2 text-[18px] text-ink">
          {note.text}
        </p>
      </Card>
    </RoleShell>
  );
}

export function NotFoundPage() {
  const { tr } = useT();
  const msg = tr("ui.notFound");
  const back = tr("ui.backToStart");
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-surface p-8 text-ink">
      <p lang={msg.lang} className="text-[24px] font-bold">
        {msg.text}
      </p>
      <Link to="/" lang={back.lang} className="text-[20px] font-bold text-info underline">
        {back.text}
      </Link>
    </main>
  );
}
