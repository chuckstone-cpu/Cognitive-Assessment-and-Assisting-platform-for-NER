/** Recorded prompt keys per pack, from public/packs/<pack>/audio/*.mp3 (vite.config.ts, task C4). */
declare module "virtual:audio-clips" {
  const clips: Record<string, string[]>;
  export default clips;
}
