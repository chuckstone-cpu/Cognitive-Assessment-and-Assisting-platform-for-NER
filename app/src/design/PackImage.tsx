import { useContext, useState } from "react";
import { useLang } from "@/i18n";
import { assetUrl, usePack, type Focus } from "@/pack";
import { PatientModeContext } from "./usePress";

export type PackImageSize = "tile" | "card" | "hero" | "thumb";

const ASPECT: Record<PackImageSize, string> = {
  tile: "1 / 1",
  card: "4 / 3",
  hero: "16 / 9",
  thumb: "1 / 1",
};

interface PackImageProps {
  id: string;
  size?: PackImageSize;
  /** Overrides the focus from the manifest. */
  focus?: Focus;
  showLabel?: boolean;
  /** In Assamese mode, adds the romanised word under the label. */
  showRoman?: boolean;
  /** Load at once. Use inside the patient area and games; everywhere else pictures load lazily. */
  eager?: boolean;
  /** Fixed picture height in px instead of the size's aspect ratio (the role picker hero strip is 320px). */
  height?: number;
  className?: string;
}

/**
 * The only way a photograph gets on screen (01_BUILD_SPEC section 6.4).
 * Label, crop and alt text always come from the pack manifest.
 */
export function PackImage({ id, size = "tile", focus, showLabel, showRoman, eager, height, className }: PackImageProps) {
  // Inside the patient area labels are 28px (04_ELDERLY_UI_GUIDELINES rule X1); elsewhere 20px.
  const labelSize = useContext(PatientModeContext) ? "p-label" : "text-[20px] font-semibold";
  const pack = usePack();
  const lang = useLang();
  const [failed, setFailed] = useState(false);
  const asset = pack.assets[id];
  const frame = height ? { height } : { aspectRatio: ASPECT[size] };
  const outer = `${size === "thumb" ? "w-24" : "w-full"} ${className ?? ""}`;

  if (!asset || failed) {
    return (
      <figure className={outer} data-pack-image={id} data-missing>
        <div
          style={frame}
          className="flex items-center justify-center rounded-medium border-[3px] border-dashed border-primary bg-card p-2 text-center text-[13px] font-bold text-primary [overflow-wrap:anywhere]"
        >
          MISSING: {id}
          {asset ? " (file)" : ""}
        </div>
      </figure>
    );
  }

  return (
    <figure className={outer} data-pack-image={id}>
      <div style={frame} className="overflow-hidden rounded-medium border border-line bg-card">
        <img
          src={assetUrl(pack, asset)}
          alt={asset.label_en}
          loading={eager ? "eager" : "lazy"}
          draggable={false}
          onError={() => setFailed(true)}
          style={{ objectPosition: focus ?? asset.focus }}
          className="h-full w-full object-cover"
        />
      </div>
      {showLabel && (
        <figcaption className="mt-2 text-center">
          {lang === "as" ? (
            <>
              <span lang="as" className={`block text-ink ${labelSize}`}>
                {asset.label_as}
              </span>
              {showRoman && <span className="block text-[13px] text-ink-soft">{asset.label_roman}</span>}
            </>
          ) : (
            <span className={`block text-ink ${labelSize}`}>{asset.label_en}</span>
          )}
        </figcaption>
      )}
    </figure>
  );
}
