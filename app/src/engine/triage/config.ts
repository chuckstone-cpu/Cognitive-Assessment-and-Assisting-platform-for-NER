// Triage thresholds (01_BUILD_SPEC section 9.5). Every number the four rules use is set here, in one place.
// CLINICIAN SIGN-OFF NEEDED: these thresholds are for a prototype and must be reviewed before any real use.

export const TRIAGE = {
  /** The person's own baseline: everything in the first 14 days of their record. */
  baselineDays: 14,

  decline: {
    /** The window compared with the baseline: the last 30 days. */
    windowDays: 30,
    /** Fewer sessions than this in the window and the rule stays quiet. */
    minSessionsInWindow: 8,
    /** Fewer baseline sessions than this and there is no baseline to compare with. */
    minBaselineSessions: 3,
    /** Fires when the window mean is at least this many SDs below the baseline mean... */
    sdsBelow: 1.0,
    /** ...where the SD is the larger of the baseline SD and this. */
    minSd: 0.3,
  },

  voice: {
    /** Jitter or shimmer more than this many baseline SDs above the baseline mean... */
    sdsAbove: 2.5,
    /** ...in at least this many... */
    minHits: 2,
    /** ...of the last this many sessions with voice. */
    lastSessions: 3,
    minBaselineSessions: 3,
  },

  belowCutoff: {
    /** The latest weekly checks that must all be at or below the cut-off. */
    checksInARow: 2,
  },

  notPlaying: {
    /** Days with no session before the family is told. */
    days: 5,
  },
} as const;
