// Microphone capture for the voice measurements (task B3). Samples go straight from the audio graph into the
// acoustic engine, chunk by chunk, and are dropped: nothing is recorded, kept or uploaded. Only the numbers
// from AcousticAnalyser.finish() leave this file.
import { AcousticAnalyser, type AcousticFeatures, type LiveFrame } from "@/engine/acoustic";

export type MicStatus = "consent-off" | "unsupported" | "denied" | "listening";

export interface Listener {
  /** Stops the microphone and returns the numbers (null when there was not enough voice). Safe to call twice. */
  stop: () => AcousticFeatures | null;
}

/** How many times this page has asked for the microphone (for the consent checks in the tests). */
let requests = 0;
export const micRequestCount = () => requests;

/**
 * Starts listening. With voice consent off it returns at once, before the microphone API is even touched,
 * so no permission prompt can appear. A denied or missing microphone is not an error: the game carries on
 * with the helper counter.
 */
export async function startListening(opts: {
  voiceConsent: boolean;
  onFrame?: (f: LiveFrame) => void;
}): Promise<{ status: MicStatus; listener: Listener | null }> {
  if (!opts.voiceConsent) return { status: "consent-off", listener: null };
  const media = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
  const Ctx = typeof window !== "undefined" ? window.AudioContext : undefined;
  if (!media?.getUserMedia || !Ctx) return { status: "unsupported", listener: null };

  let stream: MediaStream;
  try {
    requests++;
    stream = await media.getUserMedia({ audio: { channelCount: 1, echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
  } catch {
    return { status: "denied", listener: null };
  }

  const ctx = new Ctx();
  const source = ctx.createMediaStreamSource(stream);
  // ScriptProcessorNode is old but works everywhere with no extra file to cache offline. Its output is silent.
  const processor = ctx.createScriptProcessor(2048, 1, 1);
  const mute = ctx.createGain();
  mute.gain.value = 0;
  const analyser = new AcousticAnalyser(ctx.sampleRate, opts.onFrame);
  processor.onaudioprocess = (e) => analyser.push(e.inputBuffer.getChannelData(0));
  source.connect(processor);
  processor.connect(mute);
  mute.connect(ctx.destination);
  if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);

  let result: AcousticFeatures | null | undefined;
  return {
    status: "listening",
    listener: {
      stop: () => {
        if (result !== undefined) return result;
        processor.onaudioprocess = null;
        try {
          source.disconnect();
          processor.disconnect();
          mute.disconnect();
        } catch {
          // Already disconnected.
        }
        stream.getTracks().forEach((t) => t.stop());
        void ctx.close().catch(() => undefined);
        result = analyser.finish();
        return result;
      },
    },
  };
}
