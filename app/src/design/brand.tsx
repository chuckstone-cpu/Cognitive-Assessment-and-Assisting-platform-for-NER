import { usePack } from "@/pack";
import tileUrl from "./gamosa-tile.svg";

/**
 * Decorative gamosa strip (01_BUILD_SPEC section 6.5). The tile is the exact SVG from the spec.
 * Allowed only at the top of PatientShell, the top of the role picker and under the guardian home header.
 * Centred so that both ends are cut at the same place in the tile.
 */
export function GamosaBorder({ position = "top" }: { position?: "top" | "bottom" }) {
  return (
    <div
      aria-hidden
      data-gamosa={position}
      className="h-[28px] w-full shrink-0"
      style={{
        backgroundImage: `url("${tileUrl}")`,
        backgroundRepeat: "repeat-x",
        backgroundSize: "48px 28px",
        backgroundPosition: "center top",
      }}
    />
  );
}

/** App mark (section 6.6): a white japi seen from above on a gamosa-red square, with the wordmark. */
export function AppMark({ size = 64, wordmark = true }: { size?: number; wordmark?: boolean }) {
  const pack = usePack();
  const name = pack.strings["app.name"];
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    return { x1: 32 + 12.5 * Math.cos(a), y1: 32 + 12.5 * Math.sin(a), x2: 32 + 19 * Math.cos(a), y2: 32 + 19 * Math.sin(a) };
  });
  return (
    <span className="inline-flex items-center gap-3" data-app-mark>
      <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={name?.en ?? ""}>
        <rect width="64" height="64" rx="14" fill="var(--c-primary)" />
        <circle cx="32" cy="32" r="22" fill="var(--c-primary-ink)" />
        <circle cx="32" cy="32" r="9" fill="none" stroke="var(--c-primary)" strokeWidth="3" />
        <g stroke="var(--c-primary)" strokeWidth="3" strokeLinecap="round">
          {spokes.map((s, i) => (
            <line key={i} {...s} />
          ))}
        </g>
      </svg>
      {wordmark && name && (
        <span className="flex flex-col leading-tight">
          <span lang="as" className="text-[28px] font-bold text-ink">
            {name.as}
          </span>
          <span className="r-small text-ink-soft">{name.en}</span>
        </span>
      )}
    </span>
  );
}
