// A short, soft drum thump made with Web Audio (no audio file). About 250 ms, pitch falling from 150 to 55 Hz,
// so it stays low and short (rules A5 and A6). Browsers allow sound only after a touch on the page; the
// "let's start" press before the game is that touch.

let ctx: AudioContext | undefined;

export function drumThump(volume = 0.6): void {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.18);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  } catch {
    // No audio device: the pads still light up.
  }
}
