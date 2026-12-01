// Game 2, Body: "the body game". RUDAS visuospatial orientation, 5 points (01_BUILD_SPEC section 8).
export const meta = { id: "body" as const, titleKey: "g2.title", maxScore: 5 };
export { Body as Play } from "./Body";
export { BodyFigure } from "./BodyFigure";
export { COMMANDS, HIT_AREAS, hitPart, isCorrectTap, isFinished, MAX_SCORE, type BodyCommand, type HitArea, type Part } from "./hits";
