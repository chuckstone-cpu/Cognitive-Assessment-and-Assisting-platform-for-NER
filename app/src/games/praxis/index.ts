// Game 3, Praxis: "the drum beat". RUDAS praxis, 2 points (01_BUILD_SPEC section 8).
// Note for the clinic tooltip: RUDAS praxis is fist-palm alternation of both hands; this is a touchscreen
// proxy for the same alternating two-handed sequence.
export const meta = { id: "praxis" as const, titleKey: "g3.title", maxScore: 2 };
export { Drum as Play, BEAT_MS, DEMO_BEATS, PLAY_MS, GUIDE_MS } from "./Drum";
export { drumMetrics, scoreDrum as score, type DrumMetrics, type DrumTap, type Pad } from "./metrics";
export { drumThump } from "./sound";
