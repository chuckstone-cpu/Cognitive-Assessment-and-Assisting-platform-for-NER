import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

// The demo clock and the presenter's switches (01_BUILD_SPEC section 7.17).
// Kept in browser storage, not in the database, because screens read them synchronously.

export type TimeOfDay = "real" | "morning" | "midday" | "evening";
export type PartOfDay = "morning" | "midday" | "evening";

interface DemoState {
  /** Null means the pack's default patient. */
  currentPatientId: string | null;
  /** Time travel: whole days added to the real date. */
  dayOffset: number;
  timeOfDay: TimeOfDay;
  network: { village: boolean; asha4g: boolean; phc: boolean };
  /** simulateAnimals: the animal-names game counts names by itself (Phase A demo, no microphone). */
  engines: { camera: boolean; mic: boolean; simulateAnimals: boolean };
  setCurrentPatient: (id: string) => void;
  advanceDay: () => void;
  resetClock: () => void;
  setTimeOfDay: (t: TimeOfDay) => void;
  setNetwork: (n: Partial<DemoState["network"]>) => void;
  setEngines: (e: Partial<DemoState["engines"]>) => void;
  resetDemo: () => void;
}

const DEFAULTS = {
  currentPatientId: null,
  dayOffset: 0,
  timeOfDay: "real" as TimeOfDay,
  // Section 7.12: village none, ASHA phone none, PHC broadband.
  network: { village: false, asha4g: false, phc: true },
  engines: { camera: true, mic: true, simulateAnimals: false },
};

export const useDemoStore = create<DemoState>()(
  persist(
    (set) => ({
      ...DEFAULTS,
      setCurrentPatient: (currentPatientId) => set({ currentPatientId }),
      advanceDay: () => set((s) => ({ dayOffset: s.dayOffset + 1 })),
      resetClock: () => set({ dayOffset: 0 }),
      setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
      setNetwork: (n) => set((s) => ({ network: { ...s.network, ...n } })),
      setEngines: (e) => set((s) => ({ engines: { ...s.engines, ...e } })),
      resetDemo: () => set({ ...DEFAULTS }),
    }),
    {
      name: "xoworoni.demo",
      storage: createJSONStorage(() => localStorage),
      partialize: ({ currentPatientId, dayOffset, timeOfDay, network, engines }) => ({
        currentPatientId,
        dayOffset,
        timeOfDay,
        network,
        engines,
      }),
    },
  ),
);

const HOUR: Record<Exclude<TimeOfDay, "real">, number> = { morning: 9, midday: 13, evening: 18 };

/** The demo "now": the real time moved by the day offset, with the hour set when a part of day is chosen. */
export function demoNow(state: Pick<DemoState, "dayOffset" | "timeOfDay"> = useDemoStore.getState()): Date {
  const d = new Date(Date.now() + state.dayOffset * 86_400_000);
  if (state.timeOfDay !== "real") d.setHours(HOUR[state.timeOfDay], 0, 0, 0);
  return d;
}

export function partOfDay(d: Date): PartOfDay {
  const h = d.getHours();
  if (h < 12) return "morning";
  if (h < 17) return "midday";
  return "evening";
}

const pad = (n: number) => String(n).padStart(2, "0");

export function dateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function timeKey(d: Date): string {
  return `${dateKey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

/** Calendar arithmetic on "YYYY-MM-DD" keys, done at noon UTC so daylight saving never shifts a day. */
export function addDays(key: string, days: number): string {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T12:00:00Z`) - Date.parse(`${from}T12:00:00Z`)) / 86_400_000);
}

/** Today's date key on the demo clock. */
export function demoToday(): string {
  return dateKey(demoNow());
}

/** React hook: the demo clock, re-read whenever the presenter changes it. */
export function useDemoClock() {
  const dayOffset = useDemoStore((s) => s.dayOffset);
  const timeOfDay = useDemoStore((s) => s.timeOfDay);
  const now = demoNow({ dayOffset, timeOfDay });
  return { now, today: dateKey(now), part: partOfDay(now), dayOffset, timeOfDay };
}
