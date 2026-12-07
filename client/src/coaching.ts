// Coaching layer for the public Workout Tracker.
//
// This is the trainer logic, kept pure (no React, no network) so it
// can be tested without the app running:
//   1. Auto-progression + RPE — double progression from the last
//      logged performance, adjusted by how the set felt (RPE) and
//      by today's readiness.
//   2. Life-happens adjustment — one sensible revised week for a
//      missed / sick / sore / travelled week, not a redesign.
//   3. Test / re-test — baseline fitness tests, re-tested every
//      4–6 weeks, with progress vs baseline driving the next block.
//
// Sources (see docs/research/): double progression and load
// progression are the standard intermediate approach in the
// athlete-planning and full-body-plans research (add load only
// when the top of the rep range is hit with reps in reserve;
// RP / ACSM volume landmarks in
// docs/research/comprehensive-full-body-plans-and-arms/report.md);
// RPE-based auto-regulation and the ≤3/10 pain / stop-if-sharp
// rules are in docs/research/program-science-check/report.md and
// docs/research/ski-strength-mobility-carving/report.md; testing
// every 4–6 weeks follows the block structure in program.ts
// (deloads Weeks 4 and 8, peak/test near the end of a block).
// Nothing here is medical advice: sharp, spreading, or
// neurological pain is a clinician's call, not a program tweak.

export type Readiness = "fresh" | "okay" | "wrecked";
export const READINESS_LABELS: Record<Readiness, string> = {
  fresh: "Fresh",
  okay: "Okay",
  wrecked: "Wrecked",
};

export interface LoggedSet {
  w: string;
  r: string;
  d: boolean;
}

export interface ProgressionInput {
  exerciseName: string;
  /** Prescription text from the program, e.g. "3 × 8–12" or "2 × 10". */
  prescription: string;
  /** Done sets from the most recent logged session for this exercise. */
  lastSets: LoggedSet[];
  /** RPE (1–10) logged for that session, if any. */
  lastRpe?: number | null;
  /** Today's readiness, if the person logged it. */
  readiness?: Readiness | null;
  /**
   * Estimated 1RMs (Epley) from the last up-to-3 logged sessions for
   * this exercise, oldest first. Used only to spot a stall.
   */
  recentEstimates?: number[];
}

export type ProgressionAction = "add-load" | "add-rep" | "hold" | "back-off";

export interface ProgressionSuggestion {
  action: ProgressionAction;
  /** Weight to aim for next time (lb), null for bodyweight / timed moves. */
  targetWeight: number | null;
  /** Reps to aim for per set next time, null when the prescription is timed. */
  targetReps: number | null;
  /** Sets to aim for next time (usually the programmed rounds). */
  targetSets: number | null;
  /** Plain-language reason, shown next to the suggestion. */
  reason: string;
  /** True when the last 3 sessions show no progress on this lift. */
  stalled: boolean;
  /** Estimated 1RM from the last logged session, when computable. */
  lastEstimated1Rm: number | null;
}

const LOWER_BODY_WORDS = [
  "squat", "deadlift", "lunge", "leg ", "leg-", "calf", "hip", "glute",
  "hamstring", "quad", "step-down", "step-up", "cossack", "curtsy",
  "nordic", "rdl", "bulgarian", "skater",
];

export function isLowerBody(exerciseName: string): boolean {
  const n = exerciseName.toLowerCase();
  return LOWER_BODY_WORDS.some((w) => n.includes(w));
}

/** Estimated 1RM (Epley): weight × (1 + reps / 30). */
export function estimate1Rm(weightLb: number, reps: number): number {
  if (!Number.isFinite(weightLb) || !Number.isFinite(reps) || reps <= 0) return 0;
  return Math.round(weightLb * (1 + reps / 30) * 10) / 10;
}

function roundToNearest(weight: number, step: number): number {
  return Math.round(weight / step) * step;
}

/**
 * Parse a rep range from a prescription. The program writes reps two
 * ways: "3 × 8–12" (sets × reps) and bare reps with the rounds held
 * separately on the block — "8 reps", "8–12 reps", "8 / side",
 * "5 reps, 3 sec down". Returns null for timed / distance work
 * ("2 × 45 sec", "20–30 sec / side", "3 miles, easy",
 * "20 min easy, then 4 × 20-sec strides").
 */
export function parseRepRange(prescription: string): { low: number; high: number } | null {
  const p = prescription.trim();
  // Bare reps first: a leading rep count is unambiguous even when a
  // tempo cue follows ("8 reps, 3 sec down" is reps, not a hold).
  const bare = p.match(/^(\d+)\s*(?:[–\-]\s*(\d+))?\s*(?:reps\b|\/\s*side\b)/);
  if (bare) {
    const low = Number(bare[1]);
    const high = bare[2] ? Number(bare[2]) : low;
    return Number.isFinite(low) && low > 0 && high >= low ? { low, high } : null;
  }
  const m = p.match(/×\s*(\d+)\s*(?:[–\-]\s*(\d+))?/);
  if (!m) return null;
  // "4 × 20-sec strides" / "4 × 4 min" / "5 × 800 m" are not reps.
  const after = p.slice((m.index ?? 0) + m[0].length);
  if (/^\s*-?\s*(sec|min|m\b|miles?\b)/.test(after)) return null;
  const low = Number(m[1]);
  const high = m[2] ? Number(m[2]) : low;
  if (!Number.isFinite(low) || low <= 0 || high < low) return null;
  return { low, high };
}

export function parseLoggedSets(sets: LoggedSet[]): { weight: number; reps: number }[] {
  return sets
    .filter((s) => s.d)
    .map((s) => ({ weight: parseFloat(s.w), reps: parseFloat(s.r) }))
    .filter((s) => Number.isFinite(s.weight) && Number.isFinite(s.reps) && s.reps > 0);
}

export function suggestNext(input: ProgressionInput): ProgressionSuggestion {
  const done = parseLoggedSets(input.lastSets);
  const range = parseRepRange(input.prescription);
  const lower = isLowerBody(input.exerciseName);
  const step = lower ? 10 : 5;
  const rpe = input.lastRpe ?? null;
  const readiness = input.readiness ?? null;

  const estimates = (input.recentEstimates ?? []).filter((n) => n > 0);
  const stalled =
    estimates.length >= 3 &&
    estimates[estimates.length - 1]! <= estimates[estimates.length - 3]!;

  const noData: ProgressionSuggestion = {
    action: "hold",
    targetWeight: null,
    targetReps: range ? range.low : null,
    targetSets: null,
    reason:
      "No completed sets logged yet — do the prescribed reps, note the weight, and the next suggestion appears after this session.",
    stalled,
    lastEstimated1Rm: null,
  };
  if (done.length === 0) return noData;

  const topWeight = Math.max(...done.map((s) => s.weight));
  const minReps = Math.min(...done.map((s) => s.reps));
  const maxReps = Math.max(...done.map((s) => s.reps));
  const bestSet = done.reduce((a, b) =>
    estimate1Rm(b.weight, b.reps) > estimate1Rm(a.weight, a.reps) ? b : a,
  );
  const lastEstimated1Rm = estimate1Rm(bestSet.weight, bestSet.reps);

  // Wrecked today beats everything: a trainer would pull the load
  // back rather than chase a PR on a bad day.
  if (readiness === "wrecked") {
    return {
      action: "back-off",
      targetWeight: topWeight > 0 ? roundToNearest(topWeight * 0.9, 5) : null,
      targetReps: range ? range.low : null,
      targetSets: null,
      reason:
        "You logged today as wrecked, so pull the load back about 10% and keep the reps easy. One light day protects the next good one.",
      stalled,
      lastEstimated1Rm,
    };
  }

  // Bodyweight / timed work: progress by reps, not load.
  if (topWeight === 0) {
    if (range && minReps >= range.high) {
      return {
        action: "add-rep",
        targetWeight: null,
        targetReps: range.high + 1,
        targetSets: null,
        reason: `You hit ${range.high} reps on every set, so add a rep next time.`,
        stalled,
        lastEstimated1Rm,
      };
    }
    return {
      action: "hold",
      targetWeight: null,
      targetReps: range ? range.high : null,
      targetSets: null,
      reason: "Same load (bodyweight) — aim for one more rep on the last set.",
      stalled,
      lastEstimated1Rm,
    };
  }

  if (!range) {
    return {
      action: "hold",
      targetWeight: topWeight,
      targetReps: null,
      targetSets: null,
      reason: "No rep range to progress from — keep this load and aim to beat last time's reps.",
      stalled,
      lastEstimated1Rm,
    };
  }

  const hitTop = minReps >= range.high;
  const hitLow = minReps >= range.low;

  if (hitTop) {
    if (rpe !== null && rpe <= 7) {
      return {
        action: "add-load",
        // Add the step, then round to the nearest 5 lb (the smallest
        // plate pair most gyms have) — rounding to the step itself
        // would turn 135 + 10 into 150.
        targetWeight: roundToNearest(topWeight + step, 5),
        targetReps: range.low,
        targetSets: null,
        reason: `You hit ${range.high} reps on every set and it felt like RPE ${rpe} (a few reps left). Double progression: add ${step} lb and work back up from ${range.low} reps.`,
        stalled,
        lastEstimated1Rm,
      };
    }
    if (rpe !== null && rpe >= 9) {
      return {
        action: "hold",
        targetWeight: topWeight,
        targetReps: range.high,
        targetSets: null,
        reason: `You hit the reps, but at RPE ${rpe} there was nothing left. Hold the load — add weight only when the top reps feel easier.`,
        stalled,
        lastEstimated1Rm,
      };
    }
    return {
      action: "add-rep",
      targetWeight: topWeight,
      targetReps: range.high,
      targetSets: null,
      reason: `You hit ${range.high} reps on every set. No RPE logged — hold the load and confirm it feels like RPE 7 or less before adding weight.`,
      stalled,
      lastEstimated1Rm,
    };
  }

  if (hitLow) {
    return {
      action: "add-rep",
      targetWeight: topWeight,
      targetReps: Math.min(maxReps + 1, range.high),
      targetSets: null,
      reason: `You are inside the ${range.low}–${range.high} range. Hold the load and add a rep — the weight goes up once you hit ${range.high} on every set.`,
      stalled,
      lastEstimated1Rm,
    };
  }

  // Below the bottom of the range.
  if (rpe !== null && rpe >= 9) {
    return {
      action: "back-off",
      targetWeight: roundToNearest(topWeight * 0.9, 5),
      targetReps: range.low,
      targetSets: null,
      reason: `You missed the bottom of the range at RPE ${rpe}. Pull the load back about 10% and rebuild from ${range.low} reps.`,
      stalled,
      lastEstimated1Rm,
    };
  }
  return {
    action: "hold",
    targetWeight: topWeight,
    targetReps: range.low,
    targetSets: null,
    reason: `You missed the bottom of the range. Hold this load and aim for ${range.low} reps on every set before adding weight.`,
    stalled,
    lastEstimated1Rm,
  };
}

export function stallAdvice(exerciseName: string): string {
  return `No progress on ${exerciseName} for 3 sessions. A trainer would not just push harder: take a back-off week on this lift (about 10% less load), then swap the variation for 2–3 weeks — a different grip, stance, or tempo — and re-test.`;
}

// ---------- readiness ----------

export function readinessAdjustment(readiness: Readiness): {
  loadPct: number;
  setsDelta: number;
  note: string;
} {
  if (readiness === "fresh")
    return { loadPct: 0, setsDelta: 0, note: "Fresh — train as planned." };
  if (readiness === "okay")
    return {
      loadPct: 0,
      setsDelta: 0,
      note: "Okay — train as planned, but hold the load if the first set feels heavier than usual.",
    };
  return {
    loadPct: -10,
    setsDelta: -1,
    note: "Wrecked — pull loads back about 10%, drop one set per lift, skip plyo. One light day protects the next good one.",
  };
}

// ---------- fitness tests ----------

export type FitnessTestKind =
  | "run-5k"
  | "bench-5rm"
  | "squat-5rm"
  | "deadlift-5rm"
  | "ankle-dorsiflexion"
  | "single-leg-balance";

export const FITNESS_TESTS: {
  kind: FitnessTestKind;
  label: string;
  unit: string;
  /** Lower is better for timed tests. */
  lowerIsBetter: boolean;
  how: string;
}[] = [
  {
    kind: "run-5k",
    label: "5K run time",
    unit: "mm:ss",
    lowerIsBetter: true,
    how: "Run 5 km as fast as you can hold, on a flat route. Log the time as minutes:seconds.",
  },
  {
    kind: "bench-5rm",
    label: "Bench press 5RM",
    unit: "lb",
    lowerIsBetter: false,
    how: "Warm up, then the heaviest weight you can lift for 5 clean reps. Spotter on.",
  },
  {
    kind: "squat-5rm",
    label: "Front / Zercher squat 5RM",
    unit: "lb",
    lowerIsBetter: false,
    how: "Warm up, then the heaviest weight you can squat for 5 clean reps. No back squat unless your program uses it.",
  },
  {
    kind: "deadlift-5rm",
    label: "Deadlift 5RM",
    unit: "lb",
    lowerIsBetter: false,
    how: "Warm up, then the heaviest weight you can deadlift for 5 clean reps, back flat.",
  },
  {
    kind: "ankle-dorsiflexion",
    label: "Ankle dorsiflexion (knee-to-wall)",
    unit: "cm",
    lowerIsBetter: false,
    how: "Knee-to-wall test: how far can your toes sit from the wall while your knee still touches it? Log the shorter side, in cm.",
  },
  {
    kind: "single-leg-balance",
    label: "Single-leg balance",
    unit: "sec",
    lowerIsBetter: false,
    how: "Stand on one leg, eyes open, hands on hips. Log the shorter side, in seconds.",
  },
];

export function testLabel(kind: string): string {
  return FITNESS_TESTS.find((t) => t.kind === kind)?.label ?? kind;
}

export function testUnit(kind: string): string {
  return FITNESS_TESTS.find((t) => t.kind === kind)?.unit ?? "";
}

/** Parse a test value: "24:30" → 1470 (seconds) for timed tests, otherwise a plain number. */
export function parseTestValue(kind: string, raw: string): number | null {
  const text = raw.trim();
  if (kind === "run-5k") {
    const m = text.match(/^(\d+):([0-5]?\d)$/);
    if (!m) return null;
    return Number(m[1]) * 60 + Number(m[2]);
  }
  const n = parseFloat(text);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

export function formatTestValue(kind: string, value: number): string {
  if (kind === "run-5k") {
    const min = Math.floor(value / 60);
    const sec = Math.round(value % 60);
    return `${min}:${String(sec).padStart(2, "0")}`;
  }
  return String(value);
}

/** Change vs baseline, as a percentage. Positive = better, for both timed and load tests. */
export function testDeltaPct(kind: string, baseline: number, latest: number): number {
  if (!baseline) return 0;
  const lowerIsBetter =
    FITNESS_TESTS.find((t) => t.kind === kind)?.lowerIsBetter ?? false;
  const raw = ((latest - baseline) / baseline) * 100;
  return Math.round((lowerIsBetter ? -raw : raw) * 10) / 10;
}

/** A test is due if there is no baseline yet, or the last test was over 35 days ago (every 4–6 weeks). */
export function testDue(lastTestDate: string | null, todayKey: string): boolean {
  if (!lastTestDate) return true;
  const last = new Date(`${lastTestDate}T00:00:00`);
  const today = new Date(`${todayKey}T00:00:00`);
  const days = (today.getTime() - last.getTime()) / 86400000;
  return days >= 35;
}

export function nextBlockAdvice(
  kind: string,
  baseline: number | null,
  latest: number | null,
): string {
  if (baseline === null || latest === null)
    return "No baseline yet — log this test once, then re-test in 4–6 weeks. The change sets the next block.";
  const delta = testDeltaPct(kind, baseline, latest);
  if (delta >= 5)
    return `Up ${delta}% on baseline — the block worked. Keep the same structure and raise the anchor loads in the next block.`;
  if (delta >= 0)
    return `Up ${delta}% on baseline — small progress. Keep the structure, add load where the top reps feel easy.`;
  if (delta >= -5)
    return `Down ${Math.abs(delta)}% on baseline — flat or a little down. Hold the loads, check sleep and missed sessions, and re-test next block rather than forcing it.`;
  return `Down ${Math.abs(delta)}% on baseline — a real drop. Treat the next block as a rebuild: back the volume off, re-check the basics, and re-test in 4 weeks.`;
}

// ---------- life-happens adjustment ----------

export type LifeKind = "missed" | "sick" | "sore" | "travelled";
export const LIFE_KINDS: { kind: LifeKind; label: string; detail: string }[] = [
  {
    kind: "missed",
    label: "Missed a session",
    detail: "Life got in the way for one day.",
  },
  {
    kind: "sick",
    label: "Sick",
    detail: "Ill for 2–3 days — no training while feverish.",
  },
  {
    kind: "sore",
    label: "Sore / achy",
    detail: "Legs or everything is sore, but not ill or injured.",
  },
  {
    kind: "travelled",
    label: "Travelling",
    detail: "Away from the usual gym for the week.",
  },
];

export interface LifeSwap {
  fromDate: string;
  toDate: string;
  sessionTitle: string;
}

export interface LifePlan {
  kind: LifeKind;
  title: string;
  summary: string;
  /** Sessions to keep, in order. */
  keep: string[];
  /** Sessions to cut this week. */
  cut: string[];
  /** Day swaps that move a session (no manual swapping needed — apply does them). */
  swaps: LifeSwap[];
  /** Approximate volume for the revised week, as % of a normal week. */
  volumePct: number;
  /** What happens next week. */
  nextWeek: string;
  actions: string[];
}

export function planLifeAdjustment(input: {
  kind: LifeKind;
  /** This week's training sessions: { date, title } in order. */
  weekSessions: { date: string; title: string }[];
  /** Rest days this week: dates. */
  restDates: string[];
  /** Titles of sessions already completed this week. */
  completedTitles: string[];
  /** The missed session, for kind "missed". */
  missedDate?: string;
  missedTitle?: string;
}): LifePlan {
  const remaining = input.weekSessions.filter(
    (s) => !input.completedTitles.includes(s.title),
  );
  const strength = remaining.filter((s) => !/run/i.test(s.title));
  const runs = remaining.filter((s) => /run/i.test(s.title));

  if (input.kind === "missed") {
    const missed = input.missedTitle ?? remaining[0]?.title ?? "Missed session";
    const missedDate = input.missedDate ?? remaining[0]?.date ?? "";
    const rest = input.restDates[0];
    if (rest && missedDate) {
      return {
        kind: "missed",
        title: "One session moved, nothing lost",
        summary: `${missed} moves to the next rest day. Everything else stays exactly where it is.`,
        keep: input.weekSessions.map((s) => s.title),
        cut: [],
        swaps: [{ fromDate: missedDate, toDate: rest, sessionTitle: missed }],
        volumePct: 100,
        nextWeek: "Next week runs as planned.",
        actions: [
          `Move ${missed} to the rest day — one swap, done.`,
          "Do not double up two hard days to catch up.",
          "If the rest day does not work either, let it go — one missed session does not change the block.",
        ],
      };
    }
    return {
      kind: "missed",
      title: "One session missed, nothing lost",
      summary: `${missed} has no rest day left to move to this week, so it rolls to next week. Everything else stays.`,
      keep: input.weekSessions.map((s) => s.title).filter((t) => t !== missed),
      cut: [missed],
      swaps: [],
      volumePct: 80,
      nextWeek: `${missed} is first in next week, before the planned sessions.`,
      actions: [
        "Do not double up two hard days to catch up.",
        "One missed session does not change the block.",
      ],
    };
  }

  if (input.kind === "sick") {
    const keep = strength.slice(0, 2).map((s) => s.title);
    return {
      kind: "sick",
      title: "Sick week: two easy sessions only",
      summary:
        "No training while feverish. When you are back, two anchor sessions at Short size, no plyo, no heavy legs — about half a normal week.",
      keep,
      cut: remaining.map((s) => s.title).filter((t) => !keep.includes(t)),
      swaps: [],
      volumePct: 50,
      nextWeek: "Full week resumes next week. If you were ill for more than 3 days, treat next week as a rebuild week.",
      actions: [
        "Rest until the fever is gone, then one easy day before lifting.",
        "Two anchor sessions only, Short version, RPE 6 or less.",
        "No plyo, no max efforts, no long run this week.",
      ],
    };
  }

  if (input.kind === "sore") {
    const keep = [
      ...strength.filter((s) => /press/i.test(s.title)).map((s) => s.title),
      ...runs.map((s) => s.title),
    ];
    return {
      kind: "sore",
      title: "Sore week: upper body and easy cardio, legs light",
      summary:
        "Keep the press day and the easy runs. Leg days go low-impact (bike instead of runs, bodyweight instead of heavy legs) and leg volume drops by half.",
      keep: keep.length > 0 ? keep : remaining.map((s) => s.title),
      cut: remaining
        .map((s) => s.title)
        .filter((t) => !keep.includes(t)),
      swaps: [],
      volumePct: 60,
      nextWeek: "Full legs return next week if the soreness has cleared. If it has not, that is a rest-week signal, not a push-through signal.",
      actions: [
        "Press and easy runs stay as planned.",
        "Leg days: low-impact version, half the leg volume, no plyo.",
        "Sharp pain, swelling, or pain that changes how you walk: get checked, do not train through it.",
      ],
    };
  }

  // travelled
  return {
    kind: "travelled",
    title: "Travel week: two short hotel sessions",
    summary:
      "No barbell needed. Two 20–30 minute bodyweight sessions plus one easy run or bike ride, wherever you are.",
    keep: ["Hotel session 1 (push, squat, hinge, core)", "Hotel session 2 (pull, lunge, carry, core)", "Easy run or bike ride"],
    cut: remaining.map((s) => s.title),
    swaps: [],
    volumePct: 40,
    nextWeek: "Full program resumes when you are home. One travel week does not lose the block.",
    actions: [
      "Session 1: push-ups, bodyweight squats, single-leg RDL, dead bug — 3 rounds.",
      "Session 2: rows (band or table), lunges, carries, side plank — 3 rounds.",
      "Keep one easy run or bike ride if there is somewhere safe to do it.",
    ],
  };
}
