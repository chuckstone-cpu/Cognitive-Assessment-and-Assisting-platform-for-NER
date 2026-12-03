import { describe, expect, it } from "vitest";
import { AcousticAnalyser, BurstCounter, analyseSignal, speechBursts } from "./index";

/** A deterministic random generator for the test signals. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function tone(hz: number, seconds: number, rate: number, amp = 0.3): Float32Array {
  return Float32Array.from({ length: Math.round(seconds * rate) }, (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / rate));
}

/** A 150 Hz tone whose every period is stretched or shrunk at random by up to the given fraction. */
function perturbedTone(hz: number, seconds: number, rate: number, spread: number, seed = 7): Float32Array {
  const rand = rng(seed);
  const out = new Float32Array(Math.round(seconds * rate));
  let phase = 0;
  let period = 1 / hz;
  for (let i = 0; i < out.length; i++) {
    out[i] = 0.3 * Math.sin(2 * Math.PI * phase);
    phase += 1 / rate / period;
    if (phase >= 1) {
      phase -= 1;
      period = (1 / hz) * (1 + (rand() * 2 - 1) * spread);
    }
  }
  return out;
}

function concat(...parts: Float32Array[]): Float32Array {
  const out = new Float32Array(parts.reduce((a, p) => a + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
const silence = (seconds: number, rate: number) => new Float32Array(Math.round(seconds * rate));

describe("acoustic engine, synthetic signals (section 9.3)", () => {
  it("a 150 Hz tone gives F0 150 +/- 2 Hz and jitter near 0 (16 kHz)", () => {
    const f = analyseSignal(tone(150, 2, 16_000), 16_000)!;
    expect(f).not.toBeNull();
    expect(Math.abs(f.f0MedianHz - 150)).toBeLessThanOrEqual(2);
    expect(f.jitterPct).toBeLessThan(0.3);
    expect(f.f0SdSemitones).toBeLessThan(0.1);
    expect(f.shimmerPct).toBeLessThan(1);
  });

  it("works at a device rate of 48 kHz and 44.1 kHz too", () => {
    for (const rate of [48_000, 44_100]) {
      const f = analyseSignal(tone(150, 2, rate), rate)!;
      expect(Math.abs(f.f0MedianHz - 150)).toBeLessThanOrEqual(2);
      expect(f.jitterPct).toBeLessThan(0.3);
    }
  });

  it("a tone with random period perturbation gives clearly higher jitter", () => {
    const steady = analyseSignal(tone(150, 2, 16_000), 16_000)!;
    const shaky = analyseSignal(perturbedTone(150, 2, 16_000, 0.08), 16_000)!;
    expect(shaky).not.toBeNull();
    expect(shaky.jitterPct).toBeGreaterThan(steady.jitterPct + 0.5);
    expect(Math.abs(shaky.f0MedianHz - 150)).toBeLessThan(10);
  });

  it("silence gives no voiced frames (no features at all)", () => {
    expect(analyseSignal(silence(2, 16_000), 16_000)).toBeNull();
    const rand = rng(3);
    const hiss = Float32Array.from({ length: 32_000 }, () => (rand() * 2 - 1) * 0.002);
    expect(analyseSignal(hiss, 16_000)).toBeNull();
  });

  it("finds the pauses between bursts of voice and counts the bursts", () => {
    const r = 16_000;
    // Four 600 ms "words" with 400 ms silences between them.
    const sig = concat(
      silence(0.3, r),
      tone(150, 0.6, r),
      silence(0.4, r),
      tone(150, 0.6, r),
      silence(0.4, r),
      tone(150, 0.6, r),
      silence(0.4, r),
      tone(150, 0.6, r),
      silence(0.3, r),
    );
    const f = analyseSignal(sig, r)!;
    expect(f.bursts).toBe(4);
    expect(f.pauseCount).toBe(3);
    expect(f.pauseMeanS).toBeGreaterThan(0.3);
    expect(f.pauseMeanS).toBeLessThan(0.5);
    expect(f.articulationRate).toBeGreaterThan(1);
  });

  it("keeps only small numbers per frame, never the samples", () => {
    const a = new AcousticAnalyser(16_000);
    a.push(tone(150, 1, 16_000));
    // About one frame of numbers per 10 ms hop: (1000 - 40) / 10 + 1.
    expect(a.frameCount).toBeGreaterThan(90);
    expect(a.frameCount).toBeLessThan(100);
    expect(Object.keys(a.finish() ?? {})).not.toContain("samples");
  });
});

describe("word bursts for game 6", () => {
  it("joins gaps under 200 ms and drops bursts of 250 ms or less", () => {
    const frames = (pattern: [boolean, number][]) => pattern.flatMap(([v, n]) => Array<boolean>(n).fill(v));
    // 300 ms sound, 100 ms gap, 300 ms sound: one burst. Then 300 ms silence, a 200 ms blip (dropped).
    const active = frames([
      [true, 30],
      [false, 10],
      [true, 30],
      [false, 30],
      [true, 20],
      [false, 30],
    ]);
    expect(speechBursts(active)).toEqual([[0, 70]]);
  });

  it("the live counter counts one word per burst longer than 250 ms after 200 ms of silence", () => {
    const c = new BurstCounter();
    const feed = (v: boolean, n: number) => {
      for (let i = 0; i < n; i++) c.frame(v);
    };
    feed(true, 30); // word 1
    feed(false, 10); // 100 ms: too short a gap, same word
    feed(true, 30);
    feed(false, 25); // 250 ms gap
    feed(true, 20); // 200 ms: too short to count
    feed(false, 25);
    feed(true, 40); // word 2
    expect(c.count).toBe(2);
  });

  it("the live analyser reports level and pitch for each frame", () => {
    const live: { active: boolean; f0: number | null }[] = [];
    const a = new AcousticAnalyser(48_000, (f) => live.push(f));
    a.push(concat(silence(0.5, 48_000), tone(150, 1, 48_000)));
    const voiced = live.filter((f) => f.f0 !== null);
    expect(voiced.length).toBeGreaterThan(80);
    expect(Math.abs(voiced[voiced.length - 1].f0! - 150)).toBeLessThan(3);
    expect(live.slice(0, 30).every((f) => !f.active)).toBe(true);
  });
});
