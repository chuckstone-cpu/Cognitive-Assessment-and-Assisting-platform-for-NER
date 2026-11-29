import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface IconTileProps {
  icon: LucideIcon;
  /** Shown under the tile. Pass a node with lang="as" for Assamese text. */
  label?: ReactNode;
  className?: string;
}

/**
 * Stand-in for a thing that has no photograph in the manifest (01_BUILD_SPEC section 6.4).
 * Same outer shape as PackImage size="tile".
 */
export function IconTile({ icon: Icon, label, className }: IconTileProps) {
  return (
    <figure className={`w-full ${className ?? ""}`} data-icon-tile>
      <div className="flex aspect-square items-center justify-center rounded-medium border border-line bg-accent-soft">
        <Icon size={96} strokeWidth={2} className="text-ink" aria-hidden />
      </div>
      {label && <figcaption className="mt-2 text-center text-[20px] font-semibold text-ink">{label}</figcaption>}
    </figure>
  );
}
