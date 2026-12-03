// Acoustic biomarkers (01_BUILD_SPEC section 9.3). Pure TypeScript: it takes numbers in and gives numbers out.
// Audio is processed frame by frame as it arrives; only small per-frame numbers are kept, never the samples.
// There is no recording, no Blob and no MediaRecorder anywhere in the engine.

export const FRAME_MS = 40;
export const HOP_MS = 10;
export const F0_MIN = 70;
export const F0_MAX = 400;
/** A frame is voiced when its normalised autocorrelation peak is above this (and its energy is above the floor). */
export const VOICING_R = 0.45;
export const PAUSE_MIN_MS = 250;
/** Speech bursts for word counting (section 8, game 6): longer than 250 ms, separated by at least 200 ms. */
export const BURST_MIN_MS = 250;
export const BURST_GAP_MS = 200;
/** Target analysis rate: the input is averaged down to about 16 kHz to keep the pitch search cheap. */
const TARGET_RATE = 16_000;
/** Absolute energy floor (RMS, full scale 1): quieter than this is always silence. */
const ABS_FLOOR = 0.003;
/** Energy above this many times the adaptive noise floor counts as sound. */
const FLOOR_FACTOR = 3;
/** Fewer voiced frames than this (half a second) and there is not enough voice to measure. */
export const MIN_VOICED_FRAMES = 50;

export interface FrameStat {
  rms: number;
  /** Largest absolute sample in the frame. */
  peak: number;
  /** Normalised autocorrelation peak within the pitch range (0 to 1). */
  r: number;
  /** Pitch from the autocorrelation peak, Hz (meaningful only when voiced). */
  f0: number;
}

export interface AcousticFeatures {
  voicedFrames: number;
  frames: number;
  f0MedianHz: number;
  f0SdSemitones: number;
  jitterPct: number;
  shimmerPct: number;
  hnrDb: number;
  pauseCount: number;
  pauseMeanS: number;
  pauseTotalS: number;
  /** Speech bursts per second of speaking time. */
  articulationRate: number;
  bursts: number;
}

/** What each new frame reports, for live displays (level ring, pitch trace) and word counting. */
export interface LiveFrame {
  rms: number;
  active: boolean;
  /** Pitch when the frame is voiced, else null. */
  f0: number | null;
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const sd = (xs: number[]) => {
  const m = mean(xs);
  return Math.sqrt(mean(xs.map((x) => (x - m) ** 2)));
};

/** Normalised autocorrelation pitch for one frame: the first strong peak (avoids octave errors), parabolic refinement. */
export function framePitch(x: Float32Array, rate: number): { r: number; f0: number } {
  const minLag = Math.max(2, Math.floor(rate / F0_MAX));
  const maxLag = Math.min(x.length - 2, Math.ceil(rate / F0_MIN));
  // Remove the frame's mean so a DC offset does not look like periodicity.
  const m = x.reduce((a, b) => a + b, 0) / x.length;
  const y = Float32Array.from(x, (v) => v - m);
  const rs = new Float32Array(maxLag + 2);
  let best = 0;
  for (let lag = minLag - 1; lag <= maxLag + 1; lag++) {
    let num = 0;
    let e1 = 0;
    let e2 = 0;
    for (let i = 0; i + lag < y.length; i++) {
      num += y[i] * y[i + lag];
      e1 += y[i] * y[i];
      e2 += y[i + lag] * y[i + lag];
    }
    const r = e1 > 0 && e2 > 0 ? num / Math.sqrt(e1 * e2) : 0;
    rs[lag] = r;
    if (lag >= minLag && lag <= maxLag && r > best) best = r;
  }
  if (best <= 0) return { r: 0, f0: 0 };
  let lag = minLag;
  for (let l = minLag; l <= maxLag; l++) {
    if (rs[l] >= 0.9 * best && rs[l] >= rs[l - 1] && rs[l] >= rs[l + 1]) {
      lag = l;
      break;
    }
  }
  const a = rs[lag - 1];
  const b = rs[lag];
  const c = rs[lag + 1];
  const denom = a - 2 * b + c;
  const shift = denom !== 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (a - c)) / denom)) : 0;
  return { r: Math.min(1, b), f0: rate / (lag + shift) };
}

/** Runs of true values as [start, endExclusive] frame indexes. */
function runs(flags: boolean[]): [number, number][] {
  const out: [number, number][] = [];
  let start = -1;
  flags.forEach((f, i) => {
    if (f && start < 0) start = i;
    if (!f && start >= 0) {
      out.push([start, i]);
      start = -1;
    }
  });
  if (start >= 0) out.push([start, flags.length]);
  return out;
}

/** Speech bursts: sound runs with gaps shorter than 200 ms joined, then only runs longer than 250 ms kept. */
export function speechBursts(active: boolean[], hopMs = HOP_MS): [number, number][] {
  const merged: [number, number][] = [];
  for (const r of runs(active)) {
    const last = merged.at(-1);
    if (last && (r[0] - last[1]) * hopMs < BURST_GAP_MS) last[1] = r[1];
    else merged.push([r[0], r[1]]);
  }
  return merged.filter(([s, e]) => (e - s) * hopMs > BURST_MIN_MS);
}

/**
 * The adaptive noise floor: three times a low percentile of frame energy, but never above a third of the loud
 * frames (so a recording with no silence at all still counts as sound), and never below the absolute floor.
 */
function energyThreshold(rmsValues: number[]): number {
  const sorted = [...rmsValues].sort((a, b) => a - b);
  const p10 = sorted[Math.floor(sorted.length * 0.1)] ?? 0;
  const p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
  return Math.max(ABS_FLOOR, Math.min(p10 * FLOOR_FACTOR, p95 / 3));
}

/** Features from per-frame numbers. Null when there is not enough voice. */
export function featuresFromFrames(stats: FrameStat[], hopMs = HOP_MS): AcousticFeatures | null {
  if (!stats.length) return null;
  const threshold = energyThreshold(stats.map((s) => s.rms));
  const active = stats.map((s) => s.rms > threshold);
  const voiced = stats.map((s, i) => active[i] && s.r > VOICING_R && s.f0 >= F0_MIN && s.f0 <= F0_MAX);
  const voicedIdx = voiced.flatMap((v, i) => (v ? [i] : []));
  if (voicedIdx.length < MIN_VOICED_FRAMES) return null;

  const f0s = voicedIdx.map((i) => stats[i].f0);
  const f0Median = median(f0s);
  const semis = f0s.map((f) => 12 * Math.log2(f / f0Median));

  // Jitter and shimmer within voiced runs only (consecutive frames of the same run).
  const periodDiffs: number[] = [];
  const periods: number[] = [];
  const ampDiffs: number[] = [];
  const amps: number[] = [];
  for (const [s, e] of runs(voiced)) {
    for (let i = s; i < e; i++) {
      periods.push(1 / stats[i].f0);
      amps.push(stats[i].peak);
      if (i > s) {
        periodDiffs.push(Math.abs(1 / stats[i].f0 - 1 / stats[i - 1].f0));
        ampDiffs.push(Math.abs(stats[i].peak - stats[i - 1].peak));
      }
    }
  }
  const jitterPct = periodDiffs.length ? (100 * mean(periodDiffs)) / mean(periods) : 0;
  const shimmerPct = ampDiffs.length ? (100 * mean(ampDiffs)) / mean(amps) : 0;
  const hnrDb = mean(
    voicedIdx.map((i) => {
      const r = Math.min(0.999, Math.max(0.001, stats[i].r));
      return 10 * Math.log10(r / (1 - r));
    }),
  );

  // Pauses: silences longer than 250 ms between the first and last sound.
  const bursts = speechBursts(active, hopMs);
  const firstSound = active.indexOf(true);
  const lastSound = active.lastIndexOf(true);
  const pauses = runs(active.map((a) => !a))
    .filter(([s, e]) => s > firstSound && e <= lastSound && (e - s) * hopMs > PAUSE_MIN_MS)
    .map(([s, e]) => ((e - s) * hopMs) / 1000);
  const speakingS = bursts.reduce((acc, [s, e]) => acc + ((e - s) * hopMs) / 1000, 0);

  const r2 = (x: number) => Math.round(x * 100) / 100;
  return {
    voicedFrames: voicedIdx.length,
    frames: stats.length,
    f0MedianHz: r2(f0Median),
    f0SdSemitones: r2(sd(semis)),
    jitterPct: r2(jitterPct),
    shimmerPct: r2(shimmerPct),
    hnrDb: r2(hnrDb),
    pauseCount: pauses.length,
    pauseMeanS: r2(mean(pauses)),
    pauseTotalS: r2(pauses.reduce((a, b) => a + b, 0)),
    articulationRate: r2(speakingS > 0 ? bursts.length / speakingS : 0),
    bursts: bursts.length,
  };
}

/**
 * Streaming analyser. push() takes audio chunks of any length at the input rate; each 10 ms hop produces one
 * frame of numbers (and an onFrame call for live displays). Samples older than one frame are dropped.
 */
export class AcousticAnalyser {
  readonly rate: number;
  private readonly factor: number;
  private readonly frameLen: number;
  private readonly hopLen: number;
  private buf: Float32Array;
  private filled = 0;
  private sinceHop = 0;
  private acc = 0;
  private accN = 0;
  private liveFloor = Infinity;
  private readonly stats: FrameStat[] = [];

  constructor(
    inputRate: number,
    private readonly onFrame?: (f: LiveFrame) => void,
  ) {
    this.factor = Math.max(1, Math.floor(inputRate / TARGET_RATE));
    this.rate = inputRate / this.factor;
    this.frameLen = Math.round((this.rate * FRAME_MS) / 1000);
    this.hopLen = Math.round((this.rate * HOP_MS) / 1000);
    this.buf = new Float32Array(this.frameLen);
  }

  push(chunk: Float32Array): void {
    for (let i = 0; i < chunk.length; i++) {
      this.acc += chunk[i];
      if (++this.accN < this.factor) continue;
      const v = this.acc / this.factor;
      this.acc = 0;
      this.accN = 0;
      if (this.filled < this.frameLen) this.buf[this.filled++] = v;
      else {
        this.buf.copyWithin(0, 1);
        this.buf[this.frameLen - 1] = v;
      }
      if (this.filled === this.frameLen && ++this.sinceHop >= this.hopLen) {
        this.sinceHop = 0;
        this.frame();
      }
    }
  }

  private frame(): void {
    let sum = 0;
    let peak = 0;
    for (const v of this.buf) {
      sum += v * v;
      peak = Math.max(peak, Math.abs(v));
    }
    const rms = Math.sqrt(sum / this.buf.length);
    // Pitch only for frames with some energy: silence is skipped to save work.
    const { r, f0 } = rms > ABS_FLOOR ? framePitch(this.buf, this.rate) : { r: 0, f0: 0 };
    this.stats.push({ rms, peak, r, f0 });
    if (this.onFrame) {
      // Live noise floor: follows quiet frames down at once and creeps up slowly.
      this.liveFloor = Math.min(rms, this.liveFloor === Infinity ? rms : this.liveFloor * 1.002);
      const active = rms > Math.max(ABS_FLOOR, this.liveFloor * FLOOR_FACTOR);
      const voiced = active && r > VOICING_R && f0 >= F0_MIN && f0 <= F0_MAX;
      this.onFrame({ rms, active, f0: voiced ? f0 : null });
    }
  }

  get frameCount(): number {
    return this.stats.length;
  }

  /** The features for everything pushed so far. */
  finish(): AcousticFeatures | null {
    return featuresFromFrames(this.stats);
  }
}

/** Analyses a whole signal at once (used by the tests). */
export function analyseSignal(samples: Float32Array, rate: number): AcousticFeatures | null {
  const a = new AcousticAnalyser(rate);
  a.push(samples);
  return a.finish();
}

/**
 * Live word counter for game 6: one count per speech burst longer than 250 ms, after at least 200 ms of
 * silence. Feed it each live frame's "active" flag.
 */
export class BurstCounter {
  private soundMs = 0;
  private silenceMs = BURST_GAP_MS;
  private counted = false;
  count = 0;

  /** Returns true when this frame completes a new word. */
  frame(active: boolean, hopMs = HOP_MS): boolean {
    if (active) {
      if (this.silenceMs >= BURST_GAP_MS) {
        this.soundMs = 0;
        this.counted = false;
      }
      this.silenceMs = 0;
      this.soundMs += hopMs;
      if (!this.counted && this.soundMs > BURST_MIN_MS) {
        this.counted = true;
        this.count++;
        return true;
      }
    } else {
      this.silenceMs += hopMs;
    }
    return false;
  }
}
