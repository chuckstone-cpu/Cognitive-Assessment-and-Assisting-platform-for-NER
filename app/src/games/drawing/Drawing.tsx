import { Check, Undo2 } from "lucide-react";
import { useRef, useState, type PointerEvent } from "react";
import { Button, PackImage, PatientScreen, tock, useContentHeight, useNarrowScreen, useViewportWidth } from "@/design";
import { useSpeak, useT } from "@/i18n";
import type { GameResult, StepFrame } from "../types";
import { GRID, patternCoverage, scoreCube, type Dot, type Line, type Pattern } from "./geometry";

const DOT_R = 14; // dots are 28px (rule G4)
const MARGIN = 24; // space round the outer dots inside each grid
const PAUSE_MS = 1500; // a gap longer than this between lines is a micro-hesitation

interface DrawnLine {
  from: Dot;
  to: Dot;
  startMs: number;
  endMs: number;
}

interface DrawingProps {
  pattern: Pattern;
  picture: string;
  frame: StepFrame;
  onDone: (result: GameResult) => void;
  /** Debug: start with these lines drawn and this dot waiting for its partner. */
  debug?: { lines?: Line[]; pending?: Dot };
}

const same = (a: Dot | null, b: Dot | null) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
const pairKey = (a: Dot, b: Dot) => [a.join(","), b.join(",")].sort().join("-");

/**
 * Game 4, the loom pattern. The target on the left, an empty 4 x 4 dot grid on the right. Two ways to draw a
 * line, both always on (rule G4): touch one dot then another (the first dot keeps a thick ring; touching it
 * again cancels), or drag from dot to dot. Lines snap dot to dot. Undo removes the last line; Done finishes.
 * Each grid is one touch surface; the nearest dot within the touch radius is the one touched.
 */
export function Drawing({ pattern, picture, frame, onDone, debug }: DrawingProps) {
  const { tr } = useT();
  const { say } = useSpeak();
  const avail = useContentHeight();
  const width = useViewportWidth();
  const narrow = useNarrowScreen();
  const byWidth = narrow ? Math.floor(((width - 64 - 32) / 2 - 2 * MARGIN) / (GRID - 1)) : 110;
  const spacing = Math.min(110, byWidth, Math.floor((avail - 2 * MARGIN) / (GRID - 1)));
  const hit = Math.min(48, Math.floor(spacing * 0.45)); // 48px touch radius when there is room (rule G4)
  const box = spacing * (GRID - 1) + 2 * MARGIN;
  const showPicture = spacing >= 100 && !narrow;

  const startedAt = useRef(performance.now());
  const now = () => Math.round(performance.now() - startedAt.current);
  const [lines, setLines] = useState<DrawnLine[]>(() => (debug?.lines ?? []).map(([from, to], i) => ({ from, to, startMs: i * 1000, endMs: i * 1000 + 500 })));
  const [pending, setPending] = useState<{ dot: Dot; at: number } | null>(debug?.pending ? { dot: debug.pending, at: 0 } : null);
  const [drag, setDrag] = useState<{ from: Dot; x: number; y: number } | null>(null);
  const [undoCount, setUndoCount] = useState(0);
  const down = useRef<{ dot: Dot; x: number; y: number; at: number } | null>(null);
  const surface = useRef<SVGSVGElement>(null);

  const centre = ([c, r]: Dot) => ({ x: MARGIN + c * spacing, y: MARGIN + r * spacing });
  const local = (e: PointerEvent) => {
    const rect = surface.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const dotAt = (x: number, y: number): Dot | null => {
    const c = Math.round((x - MARGIN) / spacing);
    const r = Math.round((y - MARGIN) / spacing);
    if (c < 0 || r < 0 || c >= GRID || r >= GRID) return null;
    const p = centre([c, r]);
    return Math.hypot(p.x - x, p.y - y) <= hit ? [c, r] : null;
  };

  const addLine = (from: Dot, to: Dot, startMs: number) => {
    setLines((ls) => (ls.some((l) => pairKey(l.from, l.to) === pairKey(from, to)) ? ls : [...ls, { from, to, startMs, endMs: now() }]));
    setPending(null);
  };

  const tapDot = (dot: Dot) => {
    if (!pending) setPending({ dot, at: now() });
    else if (same(pending.dot, dot)) setPending(null);
    else addLine(pending.dot, dot, pending.at);
  };

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (down.current) return;
    const p = local(e);
    const dot = dotAt(p.x, p.y);
    if (!dot) return;
    tock();
    down.current = { dot, ...p, at: now() };
    try {
      surface.current?.setPointerCapture(e.pointerId);
    } catch {
      // Capture is a convenience.
    }
  };
  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const d = down.current;
    if (!d) return;
    const p = local(e);
    if (Math.hypot(p.x - d.x, p.y - d.y) > hit) setDrag({ from: d.dot, ...p });
  };
  const onUp = (e: PointerEvent<SVGSVGElement>) => {
    const d = down.current;
    down.current = null;
    setDrag(null);
    if (!d) return;
    const p = local(e);
    const end = dotAt(p.x, p.y);
    if (end && !same(end, d.dot)) addLine(d.dot, end, d.at); // a drag from dot to dot
    else if (same(end, d.dot) || Math.hypot(p.x - d.x, p.y - d.y) <= 30) tapDot(d.dot); // a tap, even a wobbly one
  };

  const undo = () => {
    setLines((ls) => ls.slice(0, -1));
    setPending(null);
    setUndoCount((n) => n + 1);
  };

  const finish = () => {
    const drawn: Line[] = lines.map((l) => [l.from, l.to]);
    const pauses = lines.slice(1).map((l, i) => ({ beforeLine: i + 1, ms: l.startMs - lines[i].endMs })).filter((p) => p.ms > PAUSE_MS);
    const cube = pattern.id === "cube" ? scoreCube(drawn) : null;
    onDone({
      correct: cube ? cube.score / 3 : patternCoverage(pattern, drawn),
      responseTimeMs: now(),
      raw: {
        patternId: pattern.id,
        scored: !!pattern.scored,
        lines,
        pauses,
        undoCount,
        totalMs: now(),
        coverage: patternCoverage(pattern, drawn),
        ...(cube ? { cube, score: cube.score } : {}),
      },
    });
  };

  const gridDots = Array.from({ length: GRID * GRID }, (_, i): Dot => [i % GRID, Math.floor(i / GRID)]);
  const lineEl = (a: Dot, b: Dot, k: string, extra = "") => {
    const p = centre(a);
    const q = centre(b);
    return <line key={k} x1={p.x} y1={p.y} x2={q.x} y2={q.y} className={`stroke-ink ${extra}`} strokeWidth={8} strokeLinecap="round" />;
  };
  const dots = (withPending: boolean) =>
    gridDots.map((d) => {
      const p = centre(d);
      const isPending = withPending && same(pending?.dot ?? null, d);
      return (
        <g key={d.join(",")}>
          {isPending && <circle cx={p.x} cy={p.y} r={26} fill="none" className="stroke-primary" strokeWidth={7} data-pending-ring />}
          <circle cx={p.x} cy={p.y} r={isPending ? DOT_R + 4 : DOT_R} className={isPending ? "fill-primary" : "fill-ink"} />
        </g>
      );
    });

  const undoLabel = tr("common.undo");
  const doneLabel = tr("common.done");

  return (
    <PatientScreen
      screenKey="drawing"
      instruction="g4.instr"
      onHome={frame.onHome}
      onIdleRest={frame.onIdleRest}
      active={frame.active}
      progress={frame.progress}
      action={
        <Button size="xl" icon={Check} lang={doneLabel.lang} onPress={finish}>
          {doneLabel.text}
        </Button>
      }
    >
      <div data-screen="drawing" data-pattern={pattern.id} data-lines={lines.length} data-pending={pending ? pending.dot.join(",") : ""} className="flex items-center justify-center gap-8">
        {showPicture && <PackImage id={picture} size="thumb" eager />}
        <svg width={box} height={box} className="shrink-0 rounded-large bg-accent-soft" aria-hidden data-target-grid>
          {pattern.lines.map(([a, b], i) => lineEl(a, b, `t${i}`))}
          {dots(false)}
        </svg>
        <svg
          ref={surface}
          width={box}
          height={box}
          role="button"
          data-touch
          data-draw-grid
          data-spacing={spacing}
          data-margin={MARGIN}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => {
            down.current = null;
            setDrag(null);
          }}
          style={{ touchAction: "none" }}
          className="shrink-0 rounded-large border-[3px] border-ink bg-card"
        >
          {lines.map((l, i) => lineEl(l.from, l.to, `d${i}`))}
          {drag && <line x1={centre(drag.from).x} y1={centre(drag.from).y} x2={drag.x} y2={drag.y} className="stroke-ink" strokeWidth={6} strokeDasharray="10 8" />}
          {dots(true)}
        </svg>
        <Button size="xl" variant="secondary" icon={Undo2} lang={undoLabel.lang} disabled={lines.length === 0} onDisabledPress={() => say("g4.instr")} onPress={undo}>
          {undoLabel.text}
        </Button>
      </div>
    </PatientScreen>
  );
}
