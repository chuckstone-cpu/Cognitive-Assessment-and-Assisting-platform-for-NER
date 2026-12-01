import { useRef, useState, type PointerEvent } from "react";
import { FIGURE_VIEWBOX, FigureDrawing } from "./FigureDrawing";
import { HIT_AREAS } from "./hits";

interface BodyFigureProps {
  /** Rendered height in px; the width follows the 300 x 520 viewBox. */
  height: number;
  /** Called with the tap point in viewBox coordinates. Absent: the figure is only a picture. */
  onTap?: (x: number, y: number) => void;
  /** Debug: draw the hit circles with their names. */
  showHits?: boolean;
}

const RING_MS = 600;

/**
 * The body figure (rule G2). One touch surface; hit areas are invisible circles in the viewBox.
 * Every tap shows the same soft gold ring where it landed for 600 ms, whichever part was touched.
 */
export function BodyFigure({ height, onTap, showHits }: BodyFigureProps) {
  const [ring, setRing] = useState<{ x: number; y: number } | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const busy = useRef(false);
  const width = (height * FIGURE_VIEWBOX.width) / FIGURE_VIEWBOX.height;

  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (!onTap || busy.current) return;
    const r = svg.current!.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * FIGURE_VIEWBOX.width;
    const y = ((e.clientY - r.top) / r.height) * FIGURE_VIEWBOX.height;
    busy.current = true;
    setRing({ x, y });
    window.setTimeout(() => {
      setRing(null);
      busy.current = false;
      onTap(x, y);
    }, RING_MS);
  };

  return (
    <svg
      ref={svg}
      viewBox={`0 0 ${FIGURE_VIEWBOX.width} ${FIGURE_VIEWBOX.height}`}
      width={width}
      height={height}
      role={onTap ? "button" : "img"}
      aria-label="figure"
      data-touch={onTap ? "" : undefined}
      data-body-figure
      onPointerDown={down}
      style={{ touchAction: "none" }}
      className="shrink-0"
    >
      <FigureDrawing />
      {showHits &&
        HIT_AREAS.map((a) => (
          <g key={a.part} data-hit={a.part}>
            <circle cx={a.x} cy={a.y} r={a.r} style={{ fill: "color-mix(in srgb, var(--c-info) 18%, transparent)", stroke: "var(--c-info)" }} strokeWidth={1.5} />
            <text x={a.x} y={a.y + 3} textAnchor="middle" fontSize={9} fontWeight={700} style={{ fill: "var(--c-ink)" }}>
              {a.part}
            </text>
          </g>
        ))}
      {ring && <circle cx={ring.x} cy={ring.y} r={22} fill="none" style={{ stroke: "var(--c-accent)" }} strokeWidth={7} data-tap-ring />}
    </svg>
  );
}
