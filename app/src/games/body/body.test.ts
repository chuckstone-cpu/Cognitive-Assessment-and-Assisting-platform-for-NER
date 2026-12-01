import { describe, expect, it } from "vitest";
import { COMMANDS, HIT_AREAS, hitPart, isCorrectTap, isFinished } from "./hits";

const leftKnee = COMMANDS.find((c) => c.key === "body.cmd.figLeftKnee")!;

describe("body figure hit areas (task A10)", () => {
  it("tapping (173, 365) scores 'left knee' correct", () => {
    expect(hitPart(173, 365)).toBe("leftKnee");
    expect(isCorrectTap(leftKnee, 173, 365)).toBe(true);
  });
  it("tapping (127, 365) scores it incorrect (that is the figure's right knee)", () => {
    expect(hitPart(127, 365)).toBe("rightKnee");
    expect(isCorrectTap(leftKnee, 127, 365)).toBe(false);
  });
  it("the figure's left is on the viewer's right: every left part has a larger x than its right twin", () => {
    for (const a of HIT_AREAS.filter((h) => h.part.startsWith("left"))) {
      const twin = HIT_AREAS.find((h) => h.part === a.part.replace("left", "right"))!;
      expect(a.x).toBeGreaterThan(twin.x);
    }
  });
  it("in the overlap between the knees the nearer centre wins", () => {
    expect(hitPart(152, 365)).toBe("leftKnee");
    expect(hitPart(148, 365)).toBe("rightKnee");
  });
  it("a tap on no part hits nothing", () => {
    expect(hitPart(150, 300)).toBeNull();
    expect(hitPart(10, 10)).toBeNull();
  });
  it("each centre hits its own part", () => {
    for (const a of HIT_AREAS) expect(hitPart(a.x, a.y)).toBe(a.part);
  });
});

describe("body game stopping rule", () => {
  it("stops after five correct", () => {
    expect(isFinished([true, true, true, true])).toBe(false);
    expect(isFinished([true, true, true, true, true])).toBe(true);
  });
  it("stops after all eight commands", () => {
    expect(isFinished([false, false, false, false, false, false, false])).toBe(false);
    expect(isFinished([false, true, false, true, false, true, false, true])).toBe(true);
  });
  it("has eight commands: four checked by the helper, four on the figure", () => {
    expect(COMMANDS).toHaveLength(8);
    expect(COMMANDS.slice(0, 4).every((c) => c.check === "helper")).toBe(true);
    expect(COMMANDS.slice(4).every((c) => c.check === "figure")).toBe(true);
  });
});
