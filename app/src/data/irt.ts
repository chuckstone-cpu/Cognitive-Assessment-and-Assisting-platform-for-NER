// Storage side of the adaptive engine (task B1): load each domain's last estimate, response-time baselines and
// recently used items, and write ability rows as a live session goes.
import { BASELINE_SESSIONS, rtBaseline, type Estimate } from "@/engine/irt";
import { db } from "./db";
import { DOMAINS, type AbilityRow, type Domain, type SessionRow } from "./types";

export interface EngineState {
  /** Each domain's latest estimate before this session (the next prior). Missing for a new patient. */
  estimates: Partial<Record<Domain, Estimate>>;
  /** Median response time over the patient's first 10 live sessions, or null with fewer than 3. */
  baselines: Record<Domain, number | null>;
  /** Items used in the last two live sessions, so practice does not repeat the same item day after day. */
  recent: Partial<Record<Domain, string[]>>;
}

const RECENT_SESSIONS = 2;
/** Memory practice already rotates its list each week; skipping recent items would only flip easy and medium. */
const NO_RECENCY: Domain[] = ["memory"];

const byTime = (sessions: Map<string, SessionRow>) => (a: AbilityRow, b: AbilityRow) =>
  a.date.localeCompare(b.date) || (sessions.get(a.sessionId)?.startedAt ?? "").localeCompare(sessions.get(b.sessionId)?.startedAt ?? "");

export async function loadEngineState(patientId: string, currentSessionId?: string): Promise<EngineState> {
  const [abilities, sessions] = await Promise.all([
    db.abilities.where("patientId").equals(patientId).toArray(),
    db.sessions.where("patientId").equals(patientId).toArray(),
  ]);
  const sessionById = new Map(sessions.map((s) => [s.id, s]));
  const estimates: EngineState["estimates"] = {};
  for (const row of abilities.filter((r) => r.sessionId !== currentSessionId).sort(byTime(sessionById))) {
    estimates[row.domain] = { theta: row.theta, se: row.se };
  }

  // Response times are measured differently in the seed (per answer) and in the live games (per game), so the
  // baseline only uses live sessions.
  const live = sessions.filter((s) => s.source === "live" && s.id !== currentSessionId).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
  const baselines = Object.fromEntries(
    DOMAINS.map((d) => {
      const rts = live.map((s) => s.domains[d]?.medianRtMs).filter((x): x is number => typeof x === "number" && x > 0);
      return [d, rtBaseline(rts.slice(0, BASELINE_SESSIONS))];
    }),
  ) as Record<Domain, number | null>;

  const recent: EngineState["recent"] = {};
  for (const s of live.slice(-RECENT_SESSIONS)) {
    for (const step of s.steps) {
      if (!step.itemId || NO_RECENCY.includes(step.gameId)) continue;
      (recent[step.gameId] ??= []).push(step.itemId);
    }
  }
  return { estimates, baselines, recent };
}

/**
 * Writes the new estimate for one domain. The first time a session writes, the other domains get their previous
 * estimate carried forward (marked carried), so the session's overall ability is still a mean of six even when
 * it is left half way. Each played domain then replaces its carried row.
 */
export async function saveAbility(session: Pick<SessionRow, "id" | "patientId" | "date">, domain: Domain, estimate: Estimate, previous: EngineState["estimates"]): Promise<void> {
  const round = (x: number) => Math.round(x * 1000) / 1000;
  await db.transaction("rw", db.abilities, async () => {
    const existing = new Set((await db.abilities.where("sessionId").equals(session.id).toArray()).map((r) => r.domain));
    const carried: AbilityRow[] = DOMAINS.filter((d) => d !== domain && !existing.has(d) && previous[d]).map((d) => ({
      id: `${session.id}-${d}`,
      sessionId: session.id,
      patientId: session.patientId,
      date: session.date,
      domain: d,
      theta: previous[d]!.theta,
      se: previous[d]!.se,
      carried: true,
    }));
    await db.abilities.bulkPut([
      ...carried,
      { id: `${session.id}-${domain}`, sessionId: session.id, patientId: session.patientId, date: session.date, domain, theta: round(estimate.theta), se: round(estimate.se) },
    ]);
  });
}
