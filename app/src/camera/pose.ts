// Camera and pose model for the body game (task B5). Frames go from the camera to the pose model and are
// dropped: nothing is recorded or stored. The model and its runtime load from /models/ on this device.
import type { Landmark } from "@/engine/pose";

export type CameraStatus = "consent-off" | "unsupported" | "denied" | "model-failed" | "on";

const MODEL_URL = "/models/pose_landmarker_lite.task";
const WASM_BASE = "/models/wasm";

interface Landmarker {
  detectForVideo: (video: HTMLVideoElement, timestampMs: number) => { landmarks: Landmark[][] };
}

/** The model is loaded once per page and kept for the next commands. */
let landmarker: Promise<Landmarker> | null = null;
function loadLandmarker(): Promise<Landmarker> {
  landmarker ??= (async () => {
    const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
    const fileset = await FilesetResolver.forVisionTasks(WASM_BASE);
    return (await PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate: "CPU" },
      runningMode: "VIDEO",
      numPoses: 1,
    })) as unknown as Landmarker;
  })();
  landmarker.catch(() => (landmarker = null));
  return landmarker;
}

/** Live camera streams on this page, so the tests can see that the camera really goes off. */
const live = new Set<MediaStream>();
export const cameraIsOn = () => [...live].some((s) => s.getVideoTracks().some((t) => t.readyState === "live"));
let requests = 0;
export const cameraRequestCount = () => requests;

export interface PoseSession {
  stop: () => void;
}

/**
 * Starts the front camera into the given video element and runs the pose model on each new frame.
 * With camera consent off it returns at once, before the camera API is touched.
 */
export async function startPose(opts: {
  cameraConsent: boolean;
  video: HTMLVideoElement;
  onPose: (landmarks: Landmark[] | null, tMs: number) => void;
}): Promise<{ status: CameraStatus; session: PoseSession | null }> {
  if (!opts.cameraConsent) return { status: "consent-off", session: null };
  const media = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
  if (!media?.getUserMedia) return { status: "unsupported", session: null };

  let stream: MediaStream;
  try {
    requests++;
    stream = await media.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  } catch {
    return { status: "denied", session: null };
  }
  live.add(stream);
  let stopped = false;
  const stop = () => {
    if (stopped) return;
    stopped = true;
    stream.getTracks().forEach((t) => t.stop());
    live.delete(stream);
    if (opts.video.srcObject === stream) opts.video.srcObject = null;
  };

  let model: Landmarker;
  try {
    model = await loadLandmarker();
  } catch {
    stop();
    return { status: "model-failed", session: null };
  }
  if (stopped) return { status: "on", session: { stop } };

  const video = opts.video;
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play().catch(() => undefined);

  let lastTime = -1;
  const tick = () => {
    if (stopped) return;
    if (video.readyState >= 2 && video.currentTime !== lastTime) {
      lastTime = video.currentTime;
      const t = performance.now();
      try {
        const result = model.detectForVideo(video, t);
        opts.onPose(result.landmarks[0] ?? null, t);
      } catch {
        // A frame the model could not read: skip it.
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return { status: "on", session: { stop } };
}
