import { useEffect, useRef, useState } from "react";
import { startPose, type CameraStatus } from "@/camera/pose";
import { PoseRule, SKELETON, type Landmark, type PoseCommand } from "@/engine/pose";

const WIDTH = 240; // section 9.4: a small preview for the helper

interface PoseCameraProps {
  command: PoseCommand;
  cameraConsent: boolean;
  /** Called once when the command has been held for 500 ms. */
  onDone: () => void;
}

/**
 * The helper's small camera preview with a skeleton (task B5). The camera starts when this mounts (body commands
 * 1 to 4) and stops when it unmounts, so it is on only during those commands. The picture is mirrored for
 * display only; the pose model gets the frames as they come, so left and right stay the person's own.
 */
export function PoseCamera({ command, cameraConsent, onDone }: PoseCameraProps) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<CameraStatus | "starting">("starting");
  const [progress, setProgress] = useState(0);
  const [seen, setSeen] = useState(false);
  const rule = useRef<PoseRule | null>(null);
  const done = useRef(onDone);
  done.current = onDone;
  const fired = useRef(false);
  // The camera loop outlives a command, so it reads the current command through a ref.
  const commandRef = useRef(command);

  // A fresh rule (and resting position) for each command.
  useEffect(() => {
    commandRef.current = command;
    rule.current = null;
    fired.current = false;
    setProgress(0);
  }, [command]);

  useEffect(() => {
    let session: { stop: () => void } | null = null;
    let cancelled = false;
    const draw = (lm: Landmark[] | null) => {
      const c = canvas.current;
      const ctx = c?.getContext("2d");
      if (!c || !ctx) return;
      ctx.clearRect(0, 0, c.width, c.height);
      if (!lm) return;
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#B3191F";
      ctx.fillStyle = "#FBF7EF";
      for (const [a, b] of SKELETON) {
        if ((lm[a].visibility ?? 1) < 0.5 || (lm[b].visibility ?? 1) < 0.5) continue;
        ctx.beginPath();
        ctx.moveTo(lm[a].x * c.width, lm[a].y * c.height);
        ctx.lineTo(lm[b].x * c.width, lm[b].y * c.height);
        ctx.stroke();
      }
    };
    // A tick later, so React's development set-up-and-tear-down check never opens the camera.
    const begin = window.setTimeout(() => {
      if (!video.current) return;
      void startPose({
        cameraConsent,
        video: video.current,
        onPose: (lm, t) => {
          draw(lm);
          setSeen(!!lm);
          const v = video.current;
          rule.current ??= new PoseRule(commandRef.current, v && v.videoHeight ? v.videoWidth / v.videoHeight : 4 / 3);
          const s = rule.current.update(lm, t);
          setProgress(s.progress);
          if (s.done && !fired.current) {
            fired.current = true;
            done.current();
          }
        },
      }).then((r) => {
        session = r.session;
        if (cancelled) session?.stop();
        else setStatus(r.status);
      });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(begin);
      session?.stop();
    };
    // The camera stays on across commands 1 to 4; only the rule changes with the command.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraConsent]);

  const hidden = status !== "on" && status !== "starting";
  return (
    <div
      data-camera-status={status}
      data-pose-seen={seen}
      data-pose-progress={progress.toFixed(2)}
      aria-hidden
      className="relative shrink-0 overflow-hidden rounded-medium border-[4px] bg-ink"
      style={{ width: WIDTH, height: (WIDTH * 3) / 4, display: hidden ? "none" : undefined, borderColor: progress > 0 ? "var(--c-positive)" : "var(--c-line)" }}
    >
      <video ref={video} muted playsInline className="absolute inset-0 h-full w-full object-cover" style={{ transform: "scaleX(-1)" }} />
      <canvas ref={canvas} width={WIDTH} height={(WIDTH * 3) / 4} className="absolute inset-0 h-full w-full" style={{ transform: "scaleX(-1)" }} data-skeleton />
    </div>
  );
}
