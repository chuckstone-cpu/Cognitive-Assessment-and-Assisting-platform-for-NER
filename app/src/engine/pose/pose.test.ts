import { describe, expect, it } from "vitest";
import { LM, PoseRule, type Landmark } from "./index";

/**
 * A person standing facing the camera, in the camera image as it comes (not mirrored): their right side is on
 * the left of the image (small x). Square image (aspect 1) so distances are easy: shoulder width is 0.2.
 */
function person(over: Partial<Record<keyof typeof LM, [number, number]>> = {}): Landmark[] {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }));
  const at: Record<keyof typeof LM, [number, number]> = {
    nose: [0.5, 0.2],
    // Real proportions: ears about 0.35 shoulder-widths apart.
    rightEar: [0.465, 0.2],
    leftEar: [0.535, 0.2],
    rightShoulder: [0.4, 0.3],
    leftShoulder: [0.6, 0.3],
    rightElbow: [0.38, 0.42],
    leftElbow: [0.62, 0.42],
    rightWrist: [0.37, 0.55],
    leftWrist: [0.63, 0.55],
    rightHip: [0.44, 0.6],
    leftHip: [0.56, 0.6],
    rightKnee: [0.44, 0.75],
    leftKnee: [0.56, 0.75],
    rightAnkle: [0.44, 0.9],
    leftAnkle: [0.56, 0.9],
    ...over,
  };
  for (const [k, [x, y]] of Object.entries(at)) lm[LM[k as keyof typeof LM]] = { x, y, visibility: 0.99 };
  return lm;
}

/** Feeds the same frame every 33 ms (30 fps) for the given time; returns the last state. */
function hold(rule: PoseRule, lm: Landmark[] | null, ms: number, start = 0) {
  let s = rule.update(lm, start);
  for (let t = start + 33; t <= start + ms; t += 33) s = rule.update(lm, t);
  return s;
}

describe("touch commands: left and right are the person's own", () => {
  it("right hand on left shoulder is recognised", () => {
    const rule = new PoseRule("rightHandLeftShoulder", 1);
    expect(hold(rule, person({ rightWrist: [0.6, 0.31] }), 600).done).toBe(true);
  });

  it("the wrong hand, or the wrong shoulder, is not", () => {
    // Left hand on the left shoulder.
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), person({ leftWrist: [0.6, 0.31] }), 600).done).toBe(false);
    // Right hand on the right shoulder.
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), person({ rightWrist: [0.4, 0.31] }), 600).done).toBe(false);
  });

  it("the touch distance is 0.6 shoulder-widths: just inside counts, just outside does not", () => {
    // Shoulder width 0.2, so the limit is 0.12 from the left shoulder at (0.6, 0.3).
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), person({ rightWrist: [0.6, 0.3 + 0.119] }), 600).done).toBe(true);
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), person({ rightWrist: [0.6, 0.3 + 0.121] }), 600).done).toBe(false);
  });

  it("must be held for 500 ms", () => {
    const touching = person({ rightWrist: [0.6, 0.31] });
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), touching, 462).done).toBe(false);
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), touching, 528).done).toBe(true);
  });

  it("letting go before 500 ms starts the hold again", () => {
    const rule = new PoseRule("rightHandLeftShoulder", 1);
    hold(rule, person({ rightWrist: [0.6, 0.31] }), 300);
    rule.update(person(), 333);
    expect(hold(rule, person({ rightWrist: [0.6, 0.31] }), 300, 366).done).toBe(false);
  });

  it("left hand on right ear is recognised; left hand on left ear is not", () => {
    expect(hold(new PoseRule("leftHandRightEar", 1), person({ leftWrist: [0.455, 0.21] }), 600).done).toBe(true);
    // The left ear is within 0.6 shoulder-widths of the right ear, so nearness to the named side decides.
    expect(hold(new PoseRule("leftHandRightEar", 1), person({ leftWrist: [0.545, 0.21] }), 600).done).toBe(false);
  });

  it("takes the image shape into account (wide 4:3 camera image)", () => {
    // In a 4:3 image the shoulders 0.15 apart in x are 0.2 apart in real proportion.
    const wide = person({ rightShoulder: [0.425, 0.3], leftShoulder: [0.575, 0.3], rightWrist: [0.575, 0.3 + 0.11] });
    expect(hold(new PoseRule("rightHandLeftShoulder", 4 / 3), wide, 600).done).toBe(true);
  });
});

describe("show commands: a hand or foot moves while the other stays still", () => {
  /** Rest frames first, then the moved pose. */
  function show(rule: PoseRule, moved: Landmark[]) {
    hold(rule, person(), 400);
    return hold(rule, moved, 600, 433);
  }

  it("show your left hand: left wrist raised more than 0.5 shoulder-widths", () => {
    expect(show(new PoseRule("leftHand", 1), person({ leftWrist: [0.63, 0.55 - 0.11] })).done).toBe(true);
    expect(show(new PoseRule("leftHand", 1), person({ leftWrist: [0.63, 0.55 - 0.09] })).done).toBe(false);
  });

  it("raising the right hand instead does not count as the left", () => {
    expect(show(new PoseRule("leftHand", 1), person({ rightWrist: [0.37, 0.3] })).done).toBe(false);
  });

  it("both hands moving does not count (the other side must stay still)", () => {
    expect(show(new PoseRule("leftHand", 1), person({ leftWrist: [0.63, 0.3], rightWrist: [0.37, 0.3] })).done).toBe(false);
  });

  it("show your right foot: right ankle moved forward or up", () => {
    expect(show(new PoseRule("rightFoot", 1), person({ rightAnkle: [0.38, 0.8] })).done).toBe(true);
    expect(show(new PoseRule("rightFoot", 1), person({ leftAnkle: [0.62, 0.8] })).done).toBe(false);
  });
});

describe("unseen", () => {
  it("no person, or a hidden limb, is never counted", () => {
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), null, 600)).toMatchObject({ done: false, unseen: "no person" });
    const hidden = person({ rightWrist: [0.6, 0.31] });
    hidden[LM.rightWrist].visibility = 0.2;
    expect(hold(new PoseRule("rightHandLeftShoulder", 1), hidden, 600).done).toBe(false);
  });
});
