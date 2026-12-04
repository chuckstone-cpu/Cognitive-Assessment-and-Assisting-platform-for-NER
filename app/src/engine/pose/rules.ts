// Body-command checks from pose landmarks (01_BUILD_SPEC section 9.4). Pure: landmarks in, a decision out.
//
// Left and right: MediaPipe's pose landmarks are named for the person's own body, as long as it is given the
// camera image as it comes (not mirrored). The preview is mirrored for display only, so it looks like a mirror
// to the helper; the landmarks fed here are never flipped. So "right wrist" below is the person's right wrist.

/** One landmark in image coordinates from 0 to 1 (x across, y down), as MediaPipe gives it. */
export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

/** MediaPipe pose landmark indexes (33 points). */
export const LM = {
  nose: 0,
  leftEar: 7,
  rightEar: 8,
  leftShoulder: 11,
  rightShoulder: 12,
  leftElbow: 13,
  rightElbow: 14,
  leftWrist: 15,
  rightWrist: 16,
  leftHip: 23,
  rightHip: 24,
  leftKnee: 25,
  rightKnee: 26,
  leftAnkle: 27,
  rightAnkle: 28,
} as const;

/** Lines of the skeleton drawn over the preview for the helper. */
export const SKELETON: [number, number][] = [
  [LM.leftShoulder, LM.rightShoulder],
  [LM.leftShoulder, LM.leftElbow],
  [LM.leftElbow, LM.leftWrist],
  [LM.rightShoulder, LM.rightElbow],
  [LM.rightElbow, LM.rightWrist],
  [LM.leftShoulder, LM.leftHip],
  [LM.rightShoulder, LM.rightHip],
  [LM.leftHip, LM.rightHip],
  [LM.leftHip, LM.leftKnee],
  [LM.leftKnee, LM.leftAnkle],
  [LM.rightHip, LM.rightKnee],
  [LM.rightKnee, LM.rightAnkle],
];

export type PoseCommand = "rightFoot" | "leftHand" | "rightHandLeftShoulder" | "leftHandRightEar";

export const POSE_RULES = {
  /** Touching: the hand within this many shoulder-widths of the target. */
  touchShoulderWidths: 0.6,
  /** Showing a hand or foot: moved more than this many shoulder-widths from where it rested... */
  moveShoulderWidths: 0.5,
  /** ...while the other side moves less than this. */
  stillShoulderWidths: 0.25,
  /** The condition must hold this long. */
  holdMs: 500,
  /** The first frames of a command set each limb's resting position. */
  restFrames: 8,
  /** Landmarks less visible than this are treated as not seen. */
  minVisibility: 0.5,
} as const;

export interface PoseState {
  /** The condition holds in this frame. */
  now: boolean;
  /** 0 to 1: how much of the 500 ms hold has passed. */
  progress: number;
  /** Held for 500 ms: the command is done. Stays true once reached. */
  done: boolean;
  /** Why the frame could not be judged, if it could not. */
  unseen?: string;
}

/** Each command: the landmark that must act, and the opposite one that should stay still (for "show" commands). */
const SHOW: Record<"rightFoot" | "leftHand", { mover: number; other: number }> = {
  rightFoot: { mover: LM.rightAnkle, other: LM.leftAnkle },
  leftHand: { mover: LM.leftWrist, other: LM.rightWrist },
};
/**
 * Touch commands: the hand, the target, and the same point on the other side. Ears are only about 0.35
 * shoulder-widths apart, so "within 0.6 shoulder-widths" alone would also accept the wrong ear; the hand must
 * also be nearer the named target than its opposite (an addition to section 9.4).
 */
const TOUCH: Record<"rightHandLeftShoulder" | "leftHandRightEar", { hand: number; target: number; opposite: number }> = {
  rightHandLeftShoulder: { hand: LM.rightWrist, target: LM.leftShoulder, opposite: LM.rightShoulder },
  leftHandRightEar: { hand: LM.leftWrist, target: LM.rightEar, opposite: LM.leftEar },
};

/**
 * Follows one command across video frames. aspect = image width / height, so distances are measured in real
 * proportions (x and y are each 0 to 1 of a non-square image).
 */
export class PoseRule {
  private heldSince: number | null = null;
  private done = false;
  private rest = new Map<number, { x: number; y: number }[]>();

  constructor(
    readonly command: PoseCommand,
    private readonly aspect = 4 / 3,
  ) {}

  private seen(lm: Landmark[], i: number): boolean {
    const p = lm[i];
    return !!p && (p.visibility ?? 1) >= POSE_RULES.minVisibility;
  }

  private dist(a: { x: number; y: number }, b: { x: number; y: number }): number {
    return Math.hypot((a.x - b.x) * this.aspect, a.y - b.y);
  }

  private restOf(i: number): { x: number; y: number } | null {
    const r = this.rest.get(i);
    if (!r || r.length < POSE_RULES.restFrames) return null;
    const mid = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
    return { x: mid(r.map((p) => p.x)), y: mid(r.map((p) => p.y)) };
  }

  /** Feed one frame's landmarks (or null when no person is seen) at time tMs. */
  update(lm: Landmark[] | null, tMs: number): PoseState {
    const state = (now: boolean, unseen?: string): PoseState => {
      if (now) this.heldSince ??= tMs;
      else this.heldSince = null;
      const progress = this.heldSince === null ? 0 : Math.min(1, (tMs - this.heldSince) / POSE_RULES.holdMs);
      if (progress >= 1) this.done = true;
      return { now, progress, done: this.done, ...(unseen ? { unseen } : {}) };
    };
    if (!lm) return state(false, "no person");
    if (!this.seen(lm, LM.leftShoulder) || !this.seen(lm, LM.rightShoulder)) return state(false, "shoulders");
    const shoulderWidth = this.dist(lm[LM.leftShoulder], lm[LM.rightShoulder]);
    if (shoulderWidth <= 0) return state(false, "shoulders");

    if (this.command === "rightHandLeftShoulder" || this.command === "leftHandRightEar") {
      const { hand, target, opposite } = TOUCH[this.command];
      if (!this.seen(lm, hand) || !this.seen(lm, target)) return state(false, "hand or target");
      const toTarget = this.dist(lm[hand], lm[target]);
      const nearer = !this.seen(lm, opposite) || toTarget < this.dist(lm[hand], lm[opposite]);
      return state(toTarget <= POSE_RULES.touchShoulderWidths * shoulderWidth && nearer);
    }

    const { mover, other } = SHOW[this.command];
    if (!this.seen(lm, mover) || !this.seen(lm, other)) return state(false, "limb");
    for (const i of [mover, other]) {
      const r = this.rest.get(i) ?? [];
      if (r.length < POSE_RULES.restFrames) r.push({ x: lm[i].x, y: lm[i].y });
      this.rest.set(i, r);
    }
    const moverRest = this.restOf(mover);
    const otherRest = this.restOf(other);
    if (!moverRest || !otherRest) return state(false, "learning rest");
    const moved = this.dist(lm[mover], moverRest) / shoulderWidth;
    const otherMoved = this.dist(lm[other], otherRest) / shoulderWidth;
    return state(moved > POSE_RULES.moveShoulderWidths && otherMoved < POSE_RULES.stillShoulderWidths);
  }
}
