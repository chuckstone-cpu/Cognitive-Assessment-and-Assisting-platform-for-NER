// Stores the voice numbers from one recording (task B3). Numbers only: there is no audio to store.
import type { AcousticFeatures } from "@/engine/acoustic";
import { db } from "./db";
import type { AcousticRow } from "./types";

export async function saveAcoustic(input: {
  id: string;
  sessionId: string;
  patientId: string;
  date: string;
  source: "game" | "album";
  features: AcousticFeatures;
}): Promise<void> {
  const f = input.features;
  const row: AcousticRow = {
    id: input.id,
    source: input.source,
    sessionId: input.sessionId,
    patientId: input.patientId,
    date: input.date,
    f0SdSemitones: f.f0SdSemitones,
    jitterPct: f.jitterPct,
    shimmerPct: f.shimmerPct,
    hnrDb: f.hnrDb,
    pauseCount: f.pauseCount,
    pauseMeanS: f.pauseMeanS,
    pauseTotalS: f.pauseTotalS,
    articulationRate: f.articulationRate,
  };
  await db.acoustics.put(row);
}
