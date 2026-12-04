// Hit areas on the body figure (01_BUILD_SPEC section 8, game 2), in the figure's viewBox (300 x 520).
// "Right" and "left" are the figure's own: the figure faces the player, so its right side is at small x.

export type Part =
  | "rightEye" | "leftEye"
  | "rightEar" | "leftEar"
  | "rightShoulder" | "leftShoulder"
  | "rightElbow" | "leftElbow"
  | "rightHand" | "leftHand"
  | "rightKnee" | "leftKnee"
  | "rightFoot" | "leftFoot";

export interface HitArea {
  part: Part;
  x: number;
  y: number;
  r: number;
}

const R = 34; // default hit radius

export const HIT_AREAS: HitArea[] = [
  { part: "rightEye", x: 136, y: 56, r: 14 },
  { part: "leftEye", x: 164, y: 56, r: 14 },
  { part: "rightEar", x: 111, y: 60, r: 16 },
  { part: "leftEar", x: 189, y: 60, r: 16 },
  { part: "rightShoulder", x: 104, y: 120, r: R },
  { part: "leftShoulder", x: 196, y: 120, r: R },
  { part: "rightElbow", x: 80, y: 195, r: R },
  { part: "leftElbow", x: 220, y: 195, r: R },
  { part: "rightHand", x: 64, y: 272, r: R },
  { part: "leftHand", x: 236, y: 272, r: R },
  { part: "rightKnee", x: 127, y: 365, r: R },
  { part: "leftKnee", x: 173, y: 365, r: R },
  { part: "rightFoot", x: 122, y: 488, r: R },
  { part: "leftFoot", x: 178, y: 488, r: R },
];

/** The part touched at a viewBox point: the nearest centre among the areas that contain it, or null. */
export function hitPart(x: number, y: number): Part | null {
  let best: { part: Part; d: number } | null = null;
  for (const a of HIT_AREAS) {
    const d = Math.hypot(a.x - x, a.y - y);
    if (d <= a.r && (!best || d < best.d)) best = { part: a.part, d };
  }
  return best?.part ?? null;
}

/** The eight commands, in order (section 8, game 2). 1 to 4: the camera when allowed, else the family member. */
export interface BodyCommand {
  key: string;
  check: "helper" | "figure";
  /** For figure commands: the part that answers it. */
  target?: Part;
  /** For helper commands: an icon for the illustration. */
  icon?: string;
  /** For helper commands: the camera check (task B5). The helper buttons stay as the fallback. */
  pose?: "rightFoot" | "leftHand" | "rightHandLeftShoulder" | "leftHandRightEar";
}

export const COMMANDS: BodyCommand[] = [
  { key: "body.cmd.rightFoot", check: "helper", icon: "Footprints", pose: "rightFoot" },
  { key: "body.cmd.leftHand", check: "helper", icon: "Hand", pose: "leftHand" },
  { key: "body.cmd.rightHandLeftShoulder", check: "helper", icon: "Hand", pose: "rightHandLeftShoulder" },
  { key: "body.cmd.leftHandRightEar", check: "helper", icon: "Ear", pose: "leftHandRightEar" },
  { key: "body.cmd.figLeftKnee", check: "figure", target: "leftKnee" },
  { key: "body.cmd.figRightElbow", check: "figure", target: "rightElbow" },
  { key: "body.cmd.figLeftEye", check: "figure", target: "leftEye" },
  { key: "body.cmd.figLeftFoot", check: "figure", target: "leftFoot" },
];

export const MAX_SCORE = 5;

/** Is a tap at this viewBox point the right answer to the command? */
export function isCorrectTap(command: BodyCommand, x: number, y: number): boolean {
  return command.check === "figure" && hitPart(x, y) === command.target;
}

/** Stop after five correct or after all eight commands. */
export function isFinished(answers: boolean[]): boolean {
  return answers.filter(Boolean).length >= MAX_SCORE || answers.length >= COMMANDS.length;
}
