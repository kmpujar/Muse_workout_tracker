// Actions for the Workout Tracker.
//
// The program template (exercises, superset blocks, weekly progression)
// lives in the client; the server stores what the user records (their
// personal setup from the conversational first-run onboarding — goals,
// issues, training days, experience, music taste — the program start
// date and goal-block length, one session row per
// trained date, per-exercise set logs including exercise swaps,
// checklist items, and adhoc exercises logged outside the program)
// plus the comprehensive exercise list: every exercise in the
// template with its muscle-group tags and where it occurs, synced
// from the client template and stored in exercise_catalog /
// exercise_occurrences so it can be combed through and audited.
// The program is unbounded: goal blocks of 12, 16, or 20 weeks
// repeat and progress, with ski readiness the short-term goal of
// the first block and the 10K and climbing strength longer-term.

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, eq } from "drizzle-orm";
import * as schema from "./schema";

// A fresh install starts on the Sunday of the current week (weeks
// run Sun–Sat); completing personal setup sets the exact Sunday
// from the person's own timezone. No fixed date is baked in.
function defaultStartDate(): string {
  const now = new Date();
  const sunday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  sunday.setDate(sunday.getDate() - sunday.getDay());
  return `${sunday.getFullYear()}-${String(sunday.getMonth() + 1).padStart(2, "0")}-${String(sunday.getDate()).padStart(2, "0")}`;
}

const setEntry = z.object({
  w: z.string().max(12),
  r: z.string().max(12),
  d: z.boolean(),
});

const exerciseLogShape = z.object({
  slotId: z.string(),
  name: z.string(),
  swappedFrom: z.string().nullable(),
  setsData: z.array(setEntry),
  note: z.string(),
});

const checkShape = z.object({
  itemId: z.string(),
  label: z.string(),
  done: z.boolean(),
});

const adhocShape = z.object({
  id: z.number(),
  date: z.string(),
  name: z.string(),
  detail: z.string(),
});

const sessionShape = z.object({
  date: z.string(),
  week: z.number(),
  cycle: z.number(),
  dayIndex: z.number(),
  title: z.string(),
  status: z.enum(["in_progress", "completed"]),
  kneePain: z.number().nullable(),
  notes: z.string(),
  completedAt: z.string().nullable(),
  createdAt: z.string(),
  logs: z.array(exerciseLogShape),
  checks: z.array(checkShape),
});

type SessionShape = z.infer<typeof sessionShape>;

// ---------- personal setup (conversational onboarding) ----------
// A new person setting this up in their own Muse answers a few
// natural questions, one at a time — name, goals, issues, training
// days, experience, music taste — and completeProfile saves the
// answers and derives their weekly schedule from them. No answer
// defaults to any particular person's goals, issues, or music. An
// install that predates onboarding carries a legacy profile
// (migration 0008): onboarded, standard Mon–Fri schedule, no
// answers invented, existing program and music untouched.

const GOAL_IDS = [
  "general-athleticism",
  "strength",
  "muscle",
  "10k",
  "ski-readiness",
  "climbing",
] as const;
const ISSUE_IDS = [
  "none",
  "knee",
  "hamstrings",
  "lower-back",
  "shoulder",
  "ankle",
  "other",
] as const;
const EXPERIENCE_IDS = [
  "beginner",
  "returning",
  "intermediate",
  "advanced",
  "unspecified",
] as const;
const MUSIC_GENRE_IDS = [
  "rock",
  "metal",
  "hip-hop",
  "pop",
  "workout-mixes",
  "something-else",
  "none",
] as const;

const profileShape = z.object({
  displayName: z.string(),
  goals: z.array(z.string()),
  goalNote: z.string(),
  issues: z.array(z.string()),
  issueNote: z.string(),
  trainingDays: z.array(z.number()),
  schedule: z.array(z.number()),
  experience: z.string(),
  musicGenres: z.array(z.string()),
  musicNote: z.string(),
  playlistUrl: z.string(),
  onboarded: z.boolean(),
  legacy: z.boolean(),
});

type ProfileShape = z.infer<typeof profileShape>;

const LEGACY_SCHEDULE = [6, 0, 1, 2, 3, 4, 5];

// Which sessions a week holds, in order, for a given number of
// training days. Mirrors templateSequence/buildSchedule in
// client/src/profile.ts (the client previews the week; this copy is
// authoritative when answers are saved) — keep the two in step.
function buildSchedule(trainingDays: number[], goals: string[]): number[] {
  const days = [...new Set(trainingDays)]
    .filter((d) => d >= 0 && d <= 6)
    .sort((a, b) => a - b);
  const runnerFirst =
    goals.includes("10k") &&
    !goals.some((g) =>
      ["strength", "muscle", "ski-readiness", "climbing"].includes(g),
    );
  const sequence =
    days.length >= 5
      ? [0, 1, 2, 3, 4]
      : days.length === 4
        ? runnerFirst
          ? [0, 1, 3, 4]
          : [0, 1, 2, 4]
        : runnerFirst
          ? [0, 1, 3]
          : [0, 2, 4];
  const schedule = [6, 5, 5, 5, 5, 5, 5];
  days.forEach((weekday, i) => {
    const template = sequence[i];
    if (template !== undefined) schedule[weekday] = template;
  });
  return schedule;
}

function parseStoredArray(text: string): unknown[] {
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function loadProfile(ctx: Ctx): Promise<ProfileShape | null> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.userProfile);
  const row = rows[0];
  if (!row) return null;
  const strings = (text: string) =>
    parseStoredArray(text).filter((x): x is string => typeof x === "string");
  const numbers = (text: string) =>
    parseStoredArray(text).filter((x): x is number => typeof x === "number");
  const schedule = numbers(row.schedule);
  return {
    displayName: row.displayName,
    goals: strings(row.goals),
    goalNote: row.goalNote,
    issues: strings(row.issues),
    issueNote: row.issueNote,
    trainingDays: numbers(row.trainingDays),
    schedule: schedule.length === 7 ? schedule : [...LEGACY_SCHEDULE],
    experience: row.experience,
    musicGenres: strings(row.musicGenres),
    musicNote: row.musicNote,
    playlistUrl: row.playlistUrl,
    onboarded: row.onboarded === 1,
    legacy: row.legacy === 1,
  };
}

// ---------- personalised routine (built by the agent) ----------
// The repo ships the exercise database, the research, the base UI,
// and a default template — not one hard-coded routine for everyone.
// After onboarding, the person's agent composes their routine from
// the catalog (getExerciseCatalog) for their goals, issues,
// experience, and days, and saves it here. A saved routine replaces
// the default template day by day; no routine means defaults.

const routineSlotShape = z.object({
  templateIndex: z.number(),
  dayTitle: z.string(),
  dayFocus: z.string(),
  blockId: z.string(),
  blockTitle: z.string(),
  blockKind: z.string(),
  blockRounds: z.number(),
  blockNote: z.string(),
  position: z.number(),
  slotId: z.string(),
  exerciseName: z.string(),
  prescription: z.string(),
  note: z.string(),
  kind: z.string(),
  alternatives: z.array(
    z.object({ name: z.string(), prescription: z.string() }),
  ),
});

const routineShape = z.object({
  name: z.string(),
  rationale: z.string(),
  builtBy: z.string(),
  updatedAt: z.string(),
  slots: z.array(routineSlotShape),
});

type RoutineShape = z.infer<typeof routineShape>;

async function loadRoutine(ctx: Ctx): Promise<RoutineShape | null> {
  const db = ctx.db<typeof schema>();
  const metaRows = await db.select().from(schema.personalRoutine);
  const meta = metaRows[0];
  if (!meta) return null;
  const rows = await db
    .select()
    .from(schema.routineSlots)
    .orderBy(asc(schema.routineSlots.templateIndex), asc(schema.routineSlots.position));
  if (rows.length === 0) return null;
  return {
    name: meta.name,
    rationale: meta.rationale,
    builtBy: meta.builtBy,
    updatedAt: meta.updatedAt.toISOString(),
    slots: rows.map((r) => ({
      templateIndex: r.templateIndex,
      dayTitle: r.dayTitle,
      dayFocus: r.dayFocus,
      blockId: r.blockId,
      blockTitle: r.blockTitle,
      blockKind: r.blockKind,
      blockRounds: r.blockRounds,
      blockNote: r.blockNote,
      position: r.position,
      slotId: r.slotId,
      exerciseName: r.exerciseName,
      prescription: r.prescription,
      note: r.note,
      kind: r.kind,
      alternatives: parseStoredArray(r.alternatives).flatMap((a) => {
        if (typeof a !== "object" || a === null) return [];
        const rec = a as Record<string, unknown>;
        return typeof rec.name === "string"
          ? [
              {
                name: rec.name,
                prescription:
                  typeof rec.prescription === "string" ? rec.prescription : "",
              },
            ]
          : [];
      }),
    })),
  };
}

// The template a date runs by default under the person's own
// schedule (their chosen training days), before any swap.
async function defaultTemplateFor(ctx: Ctx, dateKey: string): Promise<number> {
  const profile = await loadProfile(ctx);
  const schedule = profile?.schedule ?? LEGACY_SCHEDULE;
  const [y = 2026, m = 1, d = 1] = dateKey.split("-").map(Number);
  const weekday = new Date(y, m - 1, d).getDay(); // Sunday = 0
  return schedule[weekday] ?? calendarDayIndex(dateKey);
}

const sessionArgs = {
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  week: z.number().int().min(1).max(20),
  cycle: z.number().int().min(1).max(99),
  dayIndex: z.number().int().min(0).max(6),
  title: z.string().min(1).max(120),
};

async function ensureSettings(
  ctx: Ctx,
): Promise<{ startDate: string; blockLength: number; programVersion: number }> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.settings);
  const existing = rows[0];
  if (existing)
    return {
      startDate: existing.startDate,
      blockLength: existing.blockLength,
      programVersion: existing.programVersion,
    };
  const startDate = defaultStartDate();
  await db.insert(schema.settings).values({ id: 1, startDate });
  return { startDate, blockLength: 12, programVersion: 2 };
}

async function ensureSession(
  ctx: Ctx,
  args: { date: string; week: number; cycle: number; dayIndex: number; title: string },
) {
  const db = ctx.db<typeof schema>();
  const existing = await db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.date, args.date));
  const found = existing[0];
  if (found) return found;
  const inserted = await db
    .insert(schema.sessions)
    .values({
      date: args.date,
      week: args.week,
      cycle: args.cycle,
      dayIndex: args.dayIndex,
      title: args.title,
      status: "in_progress",
    })
    .returning();
  const row = inserted[0];
  if (!row) throw new Error("Could not create the session.");
  return row;
}

async function loadSessions(ctx: Ctx): Promise<SessionShape[]> {
  const db = ctx.db<typeof schema>();
  const sessionRows = await db
    .select()
    .from(schema.sessions)
    .orderBy(asc(schema.sessions.date));
  const logRows = await db.select().from(schema.exerciseLogs);
  const checkRows = await db.select().from(schema.checkItems);
  return sessionRows.map((s) => ({
    date: s.date,
    week: s.week,
    cycle: s.cycle,
    dayIndex: s.dayIndex,
    title: s.title,
    status: s.status,
    kneePain: s.kneePain,
    notes: s.notes,
    completedAt: s.completedAt ? s.completedAt.toISOString() : null,
    createdAt: s.createdAt.toISOString(),
    logs: logRows
      .filter((l) => l.sessionId === s.id)
      .map((l) => {
        let sets: z.infer<typeof setEntry>[] = [];
        try {
          const parsed: unknown = JSON.parse(l.setsData);
          if (Array.isArray(parsed)) {
            sets = parsed
              .filter(
                (x): x is { w?: unknown; r?: unknown; d?: unknown } =>
                  typeof x === "object" && x !== null,
              )
              .map((x) => ({
                w: typeof x.w === "string" ? x.w : "",
                r: typeof x.r === "string" ? x.r : "",
                d: x.d === true,
              }));
          }
        } catch {
          sets = [];
        }
        return {
          slotId: l.slotId,
          name: l.name,
          swappedFrom: l.swappedFrom,
          setsData: sets,
          note: l.note,
        };
      }),
    checks: checkRows
      .filter((c) => c.sessionId === s.id)
      .map((c) => ({ itemId: c.itemId, label: c.label, done: c.done === 1 })),
  }));
}

async function loadAdhoc(ctx: Ctx): Promise<z.infer<typeof adhocShape>[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.adhocExercises)
    .orderBy(asc(schema.adhocExercises.date), asc(schema.adhocExercises.id));
  return rows.map((r) => ({ id: r.id, date: r.date, name: r.name, detail: r.detail }));
}

const okResponse = z.object({ ok: z.literal(true) });

// ---------- day swaps ----------
// A swap exchanges what runs on two dates — in the same Sun–Sat week
// or across weeks. The effective assignment for a date is its stored
// row, or the person's own schedule for that weekday when no row
// exists (their chosen training days; the standard Mon–Fri week for
// a legacy profile). Assignments
// 0–4 are a week's training templates (press, long run, squat,
// quality run, deadlift), shown in a Sunday-first week; 5–6 mean a
// rest day. Because a swap only ever exchanges two dates'
// assignments, no session is ever dropped or duplicated: the program
// keeps exactly 3 strength days per week on average across the weeks
// involved. A session that slips past Saturday rolls over by swapping
// with a day in the following week (often its rest day), and a sore
// following Monday can swap with a day in its own week or a later one.

function calendarDayIndex(dateKey: string): number {
  const [y = 2026, m = 1, d = 1] = dateKey.split("-").map(Number);
  return (new Date(y, m - 1, d).getDay() + 6) % 7; // template index: Mon = 0 … Sun = 6
}

async function loadAssignments(
  ctx: Ctx,
): Promise<{ date: string; dayIndex: number }[]> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.dayAssignments)
    .orderBy(asc(schema.dayAssignments.date));
  return rows.map((r) => ({ date: r.date, dayIndex: r.dayIndex }));
}

async function setAssignment(ctx: Ctx, date: string, dayIndex: number) {
  const db = ctx.db<typeof schema>();
  if (dayIndex === (await defaultTemplateFor(ctx, date))) {
    // Back to the person's own schedule for that weekday — no row needed.
    await db
      .delete(schema.dayAssignments)
      .where(eq(schema.dayAssignments.date, date));
    return;
  }
  const existing = await db
    .select()
    .from(schema.dayAssignments)
    .where(eq(schema.dayAssignments.date, date));
  if (existing[0]) {
    await db
      .update(schema.dayAssignments)
      .set({ dayIndex })
      .where(eq(schema.dayAssignments.date, date));
  } else {
    await db.insert(schema.dayAssignments).values({ date, dayIndex });
  }
}


// ---------- comprehensive exercise list + body-part audit ----------
// The client walks the full program template (a 20-week block covers
// the longest goal block; Weeks 1-3 are walked as both the first
// block's Rebuild and a later block's Base) and syncs the tagged
// exercise list here. The audit is computed from the stored rows:
// representative Build weeks (5-7, past Rebuild, before deload/peak)
// averaged per week, programmed exercises only, resistance contexts
// only (main block, knee & leg strength, finisher). A set counts 1
// for each prime mover and 0.5 for each secondary muscle, the
// fractional counting that best predicted hypertrophy and strength
// in Pelland et al. 2025 (67 studies). Warm-ups, cool-downs, rest
// days, conditioning, and alternatives are reported as contexts,
// not counted as resistance sets.

const MUSCLES = [
  "Chest", "Front delts", "Side delts", "Rear delts", "Rotator cuff",
  "Serratus", "Lats", "Upper back", "Upper traps", "Lower back",
  "Biceps", "Triceps", "Forearms & grip", "Neck", "Abs", "Obliques",
  "Hip flexors", "Glutes", "Glute med", "Adductors", "Quads",
  "Hamstrings", "Calves", "Tibialis", "Cardio",
] as const;

const muscleEnum = z.enum(MUSCLES);

const catalogExerciseShape = z.object({
  normalizedName: z.string().min(1).max(120),
  name: z.string().min(1).max(120),
  primaryMuscles: z.array(muscleEnum).max(6),
  secondaryMuscles: z.array(muscleEnum).max(8),
  pattern: z.string().max(60),
});

const catalogOccurrenceShape = z.object({
  exerciseNormalizedName: z.string().min(1).max(120),
  cycleScope: z.enum(["first-block", "later-blocks", "every-block"]),
  dayIndex: z.number().int().min(0).max(6),
  dayTitles: z.array(z.string().max(80)).max(6),
  blockId: z.string().min(1).max(60),
  blockTitle: z.string().min(1).max(80),
  context: z.string().min(1).max(40),
  slotIds: z.array(z.string().max(60)).max(12),
  role: z.enum(["programmed", "alternative"]),
  alternativeFor: z.array(z.string().max(120)).max(24),
  weeks: z.array(z.number().int().min(1).max(20)).max(20),
  prescriptions: z.array(z.string().max(160)).max(24),
  setsByWeek: z.record(z.string(), z.number().min(0).max(40)),
});

function parseStringArray(text: string): string[] {
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
  } catch {
    return [];
  }
}

function parseNumberArray(text: string): number[] {
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is number => typeof x === "number")
      : [];
  } catch {
    return [];
  }
}

function parseSetsByWeek(text: string): Record<string, number> {
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "number") out[k] = v;
    }
    return out;
  } catch {
    return {};
  }
}

const round1 = (n: number) => Math.round(n * 10) / 10;

async function loadExerciseCatalog(ctx: Ctx) {
  const db = ctx.db<typeof schema>();
  const metaRows = await db.select().from(schema.exerciseCatalogMeta);
  const meta = metaRows[0];
  const exerciseRows = await db
    .select()
    .from(schema.exerciseCatalog)
    .orderBy(asc(schema.exerciseCatalog.name));
  const occurrenceRows = await db.select().from(schema.exerciseOccurrences);

  const exercises = exerciseRows.map((e) => {
    const occ = occurrenceRows.filter(
      (o) => o.exerciseNormalizedName === e.normalizedName,
    );
    const programmed = occ.filter((o) => o.role === "programmed");
    const contexts = [...new Set(programmed.map((o) => o.context))].sort();
    const dayTitles = [
      ...new Set(programmed.flatMap((o) => parseStringArray(o.dayTitles))),
    ].sort();
    const alternativeFor = [
      ...new Set(occ.flatMap((o) => parseStringArray(o.alternativeFor))),
    ].sort();
    const weeks = [...new Set(occ.flatMap((o) => parseNumberArray(o.weeks)))];
    return {
      normalizedName: e.normalizedName,
      name: e.name,
      primaryMuscles: parseStringArray(e.primaryMuscles),
      secondaryMuscles: parseStringArray(e.secondaryMuscles),
      pattern: e.pattern,
      contexts,
      dayTitles,
      alternativeFor,
      alternativeOnly: programmed.length === 0,
      occurrenceCount: occ.length,
      weekCount: weeks.length,
    };
  });

  const byNormalized = new Map(exercises.map((e) => [e.normalizedName, e]));
  const resistanceContexts = new Set(["main block", "knee & leg strength", "finisher"]);
  const audit = MUSCLES.map((muscle) => {
    let directSets = 0;
    let secondarySets = 0;
    const directDays = new Set<number>();
    const contexts = new Set<string>();
    let programmedPrimary = false;
    let alternativePrimary = false;
    const cardioDays = new Set<number>();
    for (const o of occurrenceRows) {
      const exercise = byNormalized.get(o.exerciseNormalizedName);
      if (!exercise) continue;
      const isPrimary = exercise.primaryMuscles.includes(muscle);
      const isSecondary = exercise.secondaryMuscles.includes(muscle);
      if (isPrimary && o.role === "alternative") alternativePrimary = true;
      if (o.role !== "programmed") continue;
      if (isPrimary) {
        programmedPrimary = true;
        contexts.add(o.context);
      }
      const sets =
        ([5, 6, 7].reduce(
          (sum, w) => sum + (parseSetsByWeek(o.setsByWeek)[String(w)] ?? 0),
          0,
        ) /
          3);
      if (sets === 0) continue;
      if (muscle === "Cardio" && isPrimary && (o.context === "cardio" || o.context === "conditioning")) {
        cardioDays.add(o.dayIndex);
      }
      if (!resistanceContexts.has(o.context)) continue;
      if (isPrimary) {
        directSets += sets;
        directDays.add(o.dayIndex);
      }
      if (isSecondary) secondarySets += sets;
    }
    return {
      muscle,
      directDaysPerWeek: muscle === "Cardio" ? cardioDays.size : directDays.size,
      directSetsPerWeek: round1(directSets),
      fractionalSetsPerWeek: round1(directSets + secondarySets / 2),
      contexts: [...contexts].sort(),
      programmedPrimary,
      alternativePrimary,
    };
  });

  return {
    hash: meta?.hash ?? null,
    exerciseCount: meta?.exerciseCount ?? 0,
    occurrenceCount: meta?.occurrenceCount ?? 0,
    syncedAt: meta ? meta.syncedAt.toISOString() : null,
    exercises,
    audit,
  };
}

export const Actions = {
  getState: defineAction({
    description:
      "Returns the person's personal setup profile (null when a new user has not done the conversational onboarding yet — ask them a few natural questions, one at a time, about their goals, issues, training days, experience, and music taste, then save with completeProfile; never assume another person's answers), the program start date, goal-block length, and program design version (1 previous, 2 research-aligned), every logged workout session with its exercise set logs and checklist items, day-swap assignments, and adhoc exercises logged outside the program.",
    request: z.object({}),
    response: z.object({
      profile: profileShape.nullable(),
      routine: routineShape.nullable(),
      startDate: z.string(),
      blockLength: z.number(),
      programVersion: z.number(),
      sessions: z.array(sessionShape),
      assignments: z.array(
        z.object({ date: z.string(), dayIndex: z.number() }),
      ),
      adhoc: z.array(adhocShape),
    }),
    async handler(ctx) {
      const { startDate, blockLength, programVersion } = await ensureSettings(ctx);
      const profile = await loadProfile(ctx);
      const routine = await loadRoutine(ctx);
      const sessions = await loadSessions(ctx);
      const assignments = await loadAssignments(ctx);
      const adhoc = await loadAdhoc(ctx);
      return { profile, routine, startDate, blockLength, programVersion, sessions, assignments, adhoc };
    },
  }),

  completeProfile: defineAction({
    description:
      "Saves the answers from the conversational first-run setup and derives the person's personalised weekly schedule from their training days and goals. Before calling, ask the person a few natural questions one at a time (what to call them, their goals, any issues to train around, which days they can train, their experience, and their music taste) — do not fill in another person's goals, issues, or music. On first setup this also sets the program start to the Sunday of startDate's week and the block length (16 weeks for a beginner, otherwise 12); redoing setup later updates the profile and schedule without touching the start date, block length, or any logged data.",
    request: z.object({
      displayName: z.string().trim().max(60),
      goals: z.array(z.enum(GOAL_IDS)).max(6),
      goalNote: z.string().trim().max(300),
      issues: z.array(z.enum(ISSUE_IDS)).max(7),
      issueNote: z.string().trim().max(300),
      trainingDays: z
        .array(z.number().int().min(0).max(6))
        .min(3)
        .max(5),
      experience: z.enum(EXPERIENCE_IDS),
      musicGenres: z.array(z.enum(MUSIC_GENRE_IDS)).max(7),
      musicNote: z.string().trim().max(200),
      playlistUrl: z
        .string()
        .trim()
        .max(500)
        .refine(
          (v) =>
            v === "" ||
            /^https:\/\/(open\.spotify\.com|music\.apple\.com)\//.test(v),
          "Paste a Spotify or Apple Music playlist link, or leave it blank.",
        ),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSettings(ctx);
      const existing = await loadProfile(ctx);
      const firstSetup = !existing || !existing.onboarded;
      const trainingDays = [...new Set(args.trainingDays)].sort((a, b) => a - b);
      if (trainingDays.length < 3 || trainingDays.length > 5) {
        throw new Error("Pick 3 to 5 training days.");
      }
      // "None" answers stand alone; real answers win if both arrive.
      const issues = args.issues.includes("none") && args.issues.length > 1
        ? args.issues.filter((i) => i !== "none")
        : args.issues;
      const musicGenres =
        args.musicGenres.includes("none") && args.musicGenres.length > 1
          ? args.musicGenres.filter((g) => g !== "none")
          : args.musicGenres;
      const values = {
        id: 1,
        displayName: args.displayName,
        goals: JSON.stringify(args.goals),
        goalNote: args.goalNote,
        issues: JSON.stringify(issues),
        issueNote: args.issueNote,
        trainingDays: JSON.stringify(trainingDays),
        schedule: JSON.stringify(buildSchedule(trainingDays, args.goals)),
        experience: args.experience,
        musicGenres: JSON.stringify(musicGenres),
        musicNote: args.musicNote,
        playlistUrl: args.playlistUrl,
        onboarded: 1,
        legacy: 0,
        updatedAt: new Date(),
      };
      if (existing) {
        await db
          .update(schema.userProfile)
          .set(values)
          .where(eq(schema.userProfile.id, 1));
      } else {
        await db.insert(schema.userProfile).values(values);
      }
      if (firstSetup) {
        const [y = 2026, m = 1, d = 1] = args.startDate.split("-").map(Number);
        const picked = new Date(y, m - 1, d);
        picked.setDate(picked.getDate() - picked.getDay()); // snap to Sunday
        const sunday = `${picked.getFullYear()}-${String(picked.getMonth() + 1).padStart(2, "0")}-${String(picked.getDate()).padStart(2, "0")}`;
        await db
          .update(schema.settings)
          .set({
            startDate: sunday,
            blockLength: args.experience === "beginner" ? 16 : 12,
          })
          .where(eq(schema.settings.id, 1));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  savePersonalRoutine: defineAction({
    description:
      "Saves the personalised routine the agent built for this person from the exercise database (getExerciseCatalog) and the research, replacing the default template day by day. Compose it after the conversational onboarding, for their goals, issues, experience, and training days: templateIndex 0 press, 1 long run, 2 squat, 3 quality run, 4 deadlift (only the days in their schedule need building); blocks in session order (mobility, power, main supersets of at most 4 exercises, finisher, closing stretches); every exercise with a prescription and swap alternatives from the catalog where possible. Keep slotIds stable across revisions so logged sets keep mapping. Rationale is shown to the person in plain words.",
    request: z.object({
      name: z.string().trim().min(1).max(120),
      rationale: z.string().trim().max(1000),
      builtBy: z.enum(["agent", "onboarding"]).default("agent"),
      slots: z
        .array(
          z.object({
            templateIndex: z.number().int().min(0).max(4),
            dayTitle: z.string().trim().min(1).max(80),
            dayFocus: z.string().trim().max(200),
            blockId: z.string().trim().min(1).max(60),
            blockTitle: z.string().trim().min(1).max(80),
            blockKind: z.enum(["superset", "checklist"]),
            blockRounds: z.number().int().min(1).max(6),
            blockNote: z.string().trim().max(300),
            position: z.number().int().min(0).max(200),
            slotId: z.string().trim().min(1).max(80),
            exerciseName: z.string().trim().min(1).max(120),
            prescription: z.string().trim().max(120),
            note: z.string().trim().max(300),
            kind: z.enum(["strength", "run"]),
            alternatives: z
              .array(
                z.object({
                  name: z.string().trim().min(1).max(120),
                  prescription: z.string().trim().max(120),
                }),
              )
              .max(6),
          }),
        )
        .min(1)
        .max(160),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      // Hard rule, same as the default template: a superset block
      // never renders more than 4 rows.
      const blockSizes = new Map<string, number>();
      for (const s of args.slots) {
        if (s.blockKind !== "superset") continue;
        const key = `${s.templateIndex}:${s.blockId}`;
        const n = (blockSizes.get(key) ?? 0) + 1;
        if (n > 4) {
          throw new Error(
            `Block "${s.blockTitle}" has more than 4 exercises. Split it into two blocks.`,
          );
        }
        blockSizes.set(key, n);
      }
      const db = ctx.db<typeof schema>();
      const existing = await db.select().from(schema.personalRoutine);
      const now = new Date();
      const meta = {
        id: 1,
        name: args.name,
        rationale: args.rationale,
        builtBy: args.builtBy,
        updatedAt: now,
      };
      if (existing[0]) {
        await db
          .update(schema.personalRoutine)
          .set(meta)
          .where(eq(schema.personalRoutine.id, 1));
      } else {
        await db.insert(schema.personalRoutine).values(meta);
      }
      await db.delete(schema.routineSlots);
      for (let i = 0; i < args.slots.length; i += 50) {
        await db.insert(schema.routineSlots).values(
          args.slots.slice(i, i + 50).map((s) => ({
            templateIndex: s.templateIndex,
            dayTitle: s.dayTitle,
            dayFocus: s.dayFocus,
            blockId: s.blockId,
            blockTitle: s.blockTitle,
            blockKind: s.blockKind,
            blockRounds: s.blockRounds,
            blockNote: s.blockNote,
            position: s.position,
            slotId: s.slotId,
            exerciseName: s.exerciseName,
            prescription: s.prescription,
            note: s.note,
            kind: s.kind,
            alternatives: JSON.stringify(s.alternatives),
          })),
        );
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  clearPersonalRoutine: defineAction({
    description:
      "Removes the personalised routine so the base default template renders again. Logged sessions and set logs are kept.",
    request: z.object({}),
    response: okResponse,
    async handler(ctx): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.routineSlots);
      await db.delete(schema.personalRoutine);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  swapDays: defineAction({
    description:
      "Exchanges what runs on two dates, in the same week or across weeks (a day swap or a rollover: the sessions exchange dates, nothing is dropped or duplicated, so the program keeps its 3 strength days per week across the weeks involved; a training day can swap with a rest day, in its own Sun–Sat week or the next, to move the session there). Also retitles any sessions already logged on those dates.",
    request: z.object({
      dateA: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      dateB: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      titleA: z.string().min(1).max(120),
      titleB: z.string().min(1).max(120),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { dateA, dateB } = args;
      if (dateA === dateB) throw new Error("Pick two different days to swap.");
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.dayAssignments);
      const effA =
        rows.find((r) => r.date === dateA)?.dayIndex ??
        (await defaultTemplateFor(ctx, dateA));
      const effB =
        rows.find((r) => r.date === dateB)?.dayIndex ??
        (await defaultTemplateFor(ctx, dateB));
      await setAssignment(ctx, dateA, effB);
      await setAssignment(ctx, dateB, effA);
      // Sessions already logged on those dates follow their workout:
      // retitle and re-index them to the template day now on that date.
      await db
        .update(schema.sessions)
        .set({ dayIndex: effB, title: args.titleA, updatedAt: new Date() })
        .where(eq(schema.sessions.date, dateA));
      await db
        .update(schema.sessions)
        .set({ dayIndex: effA, title: args.titleB, updatedAt: new Date() })
        .where(eq(schema.sessions.date, dateB));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  clearWeekSwaps: defineAction({
    description:
      "Clears day swaps for the given dates (one Sun–Sat week, plus any cross-week swap counterparts in other weeks so an exchange is never half-undone), returning each date to the person's own schedule for that weekday, and retitles any logged sessions on those dates back to their own day.",
    request: z.object({
      entries: z
        .array(
          z.object({
            date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
            dayIndex: z.number().int().min(0).max(6),
            title: z.string().min(1).max(120),
          }),
        )
        .min(1)
        .max(21),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      for (const e of args.entries) {
        await db
          .delete(schema.dayAssignments)
          .where(eq(schema.dayAssignments.date, e.date));
        await db
          .update(schema.sessions)
          .set({ dayIndex: e.dayIndex, title: e.title, updatedAt: new Date() })
          .where(eq(schema.sessions.date, e.date));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setStartDate: defineAction({
    description: "Sets the Sunday the program starts on (weeks run Sun–Sat; a non-Sunday date snaps to its week's Sunday). Goal blocks of 12, 16, or 20 weeks run from there, unbounded.",
    request: z.object({
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSettings(ctx);
      const [y = 2026, m = 1, d = 1] = args.startDate.split("-").map(Number);
      const picked = new Date(y, m - 1, d);
      picked.setDate(picked.getDate() - picked.getDay()); // snap to Sunday
      const sunday = `${picked.getFullYear()}-${String(picked.getMonth() + 1).padStart(2, "0")}-${String(picked.getDate()).padStart(2, "0")}`;
      await db
        .update(schema.settings)
        .set({ startDate: sunday })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setBlockLength: defineAction({
    description:
      "Sets the goal-block length in weeks (12, 16, or 20 depending on the goal). The program continues block after block, unbounded; this only changes where the peak/test window and taper fall inside each block.",
    request: z.object({
      blockLength: z.union([z.literal(12), z.literal(16), z.literal(20)]),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSettings(ctx);
      await db
        .update(schema.settings)
        .set({ blockLength: args.blockLength })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setProgramVersion: defineAction({
    description:
      "Switches the program design version: 2 is the research-aligned design, 1 restores the previous day design. Logged sessions, set logs, checklist rows, swaps, and adhoc entries are never changed by switching.",
    request: z.object({
      programVersion: z.union([z.literal(1), z.literal(2)]),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSettings(ctx);
      await db
        .update(schema.settings)
        .set({ programVersion: args.programVersion })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  syncExerciseCatalog: defineAction({
    description:
      "Stores the comprehensive exercise list in the local database: every exercise in the program template with muscle-group tags, plus where each one occurs across days, blocks, warm-ups, cool-downs, rest days, and swap alternatives. Replaces the stored list when the program template changes.",
    request: z.object({
      hash: z.string().min(1).max(80),
      exercises: z.array(catalogExerciseShape).min(1).max(400),
      occurrences: z.array(catalogOccurrenceShape).min(1).max(3000),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const metaRows = await db.select().from(schema.exerciseCatalogMeta);
      if (metaRows[0]?.hash === args.hash) return { ok: true };
      await db.delete(schema.exerciseOccurrences);
      await db.delete(schema.exerciseCatalog);
      const now = new Date();
      for (let i = 0; i < args.exercises.length; i += 100) {
        await db.insert(schema.exerciseCatalog).values(
          args.exercises.slice(i, i + 100).map((e) => ({
            normalizedName: e.normalizedName,
            name: e.name,
            primaryMuscles: JSON.stringify(e.primaryMuscles),
            secondaryMuscles: JSON.stringify(e.secondaryMuscles),
            pattern: e.pattern,
            updatedAt: now,
          })),
        );
      }
      for (let i = 0; i < args.occurrences.length; i += 100) {
        await db.insert(schema.exerciseOccurrences).values(
          args.occurrences.slice(i, i + 100).map((o) => ({
            exerciseNormalizedName: o.exerciseNormalizedName,
            cycleScope: o.cycleScope,
            dayIndex: o.dayIndex,
            dayTitles: JSON.stringify(o.dayTitles),
            blockId: o.blockId,
            blockTitle: o.blockTitle,
            context: o.context,
            slotIds: JSON.stringify(o.slotIds),
            role: o.role,
            alternativeFor: JSON.stringify(o.alternativeFor),
            weeks: JSON.stringify(o.weeks),
            prescriptions: JSON.stringify(o.prescriptions),
            setsByWeek: JSON.stringify(o.setsByWeek),
          })),
        );
      }
      const metaValues = {
        id: 1,
        hash: args.hash,
        exerciseCount: args.exercises.length,
        occurrenceCount: args.occurrences.length,
        syncedAt: now,
      };
      if (metaRows[0]) {
        await db
          .update(schema.exerciseCatalogMeta)
          .set(metaValues)
          .where(eq(schema.exerciseCatalogMeta.id, 1));
      } else {
        await db.insert(schema.exerciseCatalogMeta).values(metaValues);
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  getExerciseCatalog: defineAction({
    description:
      "Returns the exercise database: the stored comprehensive exercise list with muscle-group tags and where each exercise occurs (days, blocks, warm-ups, cool-downs, rest days, swap alternatives), plus a body-part audit computed from the stored rows (direct days and fractional sets per week in representative Build weeks, and which contexts each muscle appears in). This is the database the agent composes a person's routine from, together with RESEARCH.md in the repo.",
    request: z.object({}),
    response: z.object({
      hash: z.string().nullable(),
      exerciseCount: z.number(),
      occurrenceCount: z.number(),
      syncedAt: z.string().nullable(),
      exercises: z.array(
        z.object({
          normalizedName: z.string(),
          name: z.string(),
          primaryMuscles: z.array(z.string()),
          secondaryMuscles: z.array(z.string()),
          pattern: z.string(),
          contexts: z.array(z.string()),
          dayTitles: z.array(z.string()),
          alternativeFor: z.array(z.string()),
          alternativeOnly: z.boolean(),
          occurrenceCount: z.number(),
          weekCount: z.number(),
        }),
      ),
      audit: z.array(
        z.object({
          muscle: z.string(),
          directDaysPerWeek: z.number(),
          directSetsPerWeek: z.number(),
          fractionalSetsPerWeek: z.number(),
          contexts: z.array(z.string()),
          programmedPrimary: z.boolean(),
          alternativePrimary: z.boolean(),
        }),
      ),
    }),
    async handler(ctx) {
      return await loadExerciseCatalog(ctx);
    },
  }),

  saveExerciseLog: defineAction({
    description:
      "Saves one exercise's set-by-set log (weights, reps, done flags, chosen exercise name and any swap) for a day's session, creating the session if needed.",
    request: z.object({
      ...sessionArgs,
      slotId: z.string().min(1).max(80),
      name: z.string().min(1).max(120),
      swappedFrom: z.string().max(120).nullable(),
      setsData: z.array(setEntry).max(12),
      note: z.string().max(500),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const session = await ensureSession(ctx, args);
      const existing = await db
        .select()
        .from(schema.exerciseLogs)
        .where(eq(schema.exerciseLogs.sessionId, session.id));
      const found = existing.find((l) => l.slotId === args.slotId);
      const values = {
        sessionId: session.id,
        slotId: args.slotId,
        name: args.name,
        swappedFrom: args.swappedFrom,
        setsData: JSON.stringify(args.setsData),
        note: args.note,
        updatedAt: new Date(),
      };
      if (found) {
        await db
          .update(schema.exerciseLogs)
          .set(values)
          .where(eq(schema.exerciseLogs.id, found.id));
      } else {
        await db.insert(schema.exerciseLogs).values(values);
      }
      await db
        .update(schema.sessions)
        .set({ updatedAt: new Date() })
        .where(eq(schema.sessions.id, session.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setCheck: defineAction({
    description:
      "Marks one checklist item (core, conditioning, plyo, or knee strength) done or not done for a day's session.",
    request: z.object({
      ...sessionArgs,
      itemId: z.string().min(1).max(80),
      label: z.string().min(1).max(200),
      done: z.boolean(),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const session = await ensureSession(ctx, args);
      const existing = await db
        .select()
        .from(schema.checkItems)
        .where(eq(schema.checkItems.sessionId, session.id));
      const found = existing.find((c) => c.itemId === args.itemId);
      if (found) {
        await db
          .update(schema.checkItems)
          .set({ done: args.done ? 1 : 0, label: args.label })
          .where(eq(schema.checkItems.id, found.id));
      } else {
        await db.insert(schema.checkItems).values({
          sessionId: session.id,
          itemId: args.itemId,
          label: args.label,
          done: args.done ? 1 : 0,
        });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setSessionMeta: defineAction({
    description:
      "Saves a session's completion status and free-text notes. (The knee_pain column is kept for scores logged before the check-in was removed; the client no longer sets it.)",
    request: z.object({
      ...sessionArgs,
      completed: z.boolean(),
      kneePain: z.number().int().min(0).max(10).nullable(),
      notes: z.string().max(2000),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const session = await ensureSession(ctx, args);
      await db
        .update(schema.sessions)
        .set({
          status: args.completed ? "completed" : "in_progress",
          completedAt: args.completed ? (session.completedAt ?? new Date()) : null,
          kneePain: args.kneePain,
          notes: args.notes,
          updatedAt: new Date(),
        })
        .where(eq(schema.sessions.id, session.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
  addAdhoc: defineAction({
    description:
      "Logs an adhoc exercise done outside the program (e.g. a bike ride, hike, climb, or extra lift) on a date, with a free-form detail like distance, duration, or sets. Works on rest days and days with no session; does not affect session completion or stats.",
    request: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      name: z.string().trim().min(1).max(120),
      detail: z.string().trim().max(200),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.insert(schema.adhocExercises).values({
        date: args.date,
        name: args.name,
        detail: args.detail,
      });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateAdhoc: defineAction({
    description: "Edits the name or detail of a logged adhoc exercise.",
    request: z.object({
      id: z.number().int().positive(),
      name: z.string().trim().min(1).max(120),
      detail: z.string().trim().max(200),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.adhocExercises)
        .set({ name: args.name, detail: args.detail, updatedAt: new Date() })
        .where(eq(schema.adhocExercises.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteAdhoc: defineAction({
    description: "Deletes a logged adhoc exercise.",
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .delete(schema.adhocExercises)
        .where(eq(schema.adhocExercises.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  // ---------- coaching: auto-progression + RPE, life-happens, tests ----------
  // The trainer logic itself lives in client/src/coaching.ts (pure,
  // tested): double progression from the last logged sets, RPE and
  // readiness shaping the next suggestion, one revised week per
  // life event, and baseline / re-test every 4–6 weeks. The server
  // only stores what the person records, so a suggestion is always
  // recomputed from their own logged data — never invented.
  getCoachingState: defineAction({
    description:
      "Returns the coaching state: readiness logged per date, RPE logged per exercise slot, fitness tests (baseline and re-tests), and any active life-happens week adjustments. The client recomputes progression suggestions from these plus the logged sessions in getState.",
    request: z.object({}),
    response: z.object({
      readiness: z.array(
        z.object({
          date: z.string(),
          readiness: z.enum(["fresh", "okay", "wrecked"]),
          note: z.string(),
        }),
      ),
      rpe: z.array(
        z.object({
          date: z.string(),
          slotId: z.string(),
          exerciseName: z.string(),
          rpe: z.number(),
        }),
      ),
      tests: z.array(
        z.object({
          id: z.number(),
          date: z.string(),
          kind: z.string(),
          value: z.number(),
          unit: z.string(),
          note: z.string(),
        }),
      ),
      adjustments: z.array(
        z.object({
          id: z.number(),
          weekStart: z.string(),
          kind: z.string(),
          reason: z.string(),
          planJson: z.string(),
          status: z.string(),
        }),
      ),
    }),
    async handler(ctx) {
      const db = ctx.db<typeof schema>();
      const readinessRows = await db.select().from(schema.readinessLogs);
      const sessionRows = await db.select().from(schema.sessions);
      const sessionDateById = new Map(sessionRows.map((s) => [s.id, s.date]));
      const rpeRows = await db.select().from(schema.exerciseRpe);
      const testRows = await db
        .select()
        .from(schema.fitnessTests)
        .orderBy(asc(schema.fitnessTests.date), asc(schema.fitnessTests.id));
      const adjRows = await db
        .select()
        .from(schema.weekAdjustments)
        .orderBy(asc(schema.weekAdjustments.weekStart), asc(schema.weekAdjustments.id));
      return {
        readiness: readinessRows.map((r) => ({
          date: r.date,
          readiness: (r.readiness === "fresh" || r.readiness === "wrecked" ? r.readiness : "okay") as "fresh" | "okay" | "wrecked",
          note: r.note,
        })),
        rpe: rpeRows.map((r) => ({
          date: sessionDateById.get(r.sessionId) ?? "",
          slotId: r.slotId,
          exerciseName: r.exerciseName,
          rpe: r.rpe,
        })),
        tests: testRows.map((t) => ({
          id: t.id,
          date: t.date,
          kind: t.kind,
          value: t.value,
          unit: t.unit,
          note: t.note,
        })),
        adjustments: adjRows.map((a) => ({
          id: a.id,
          weekStart: a.weekStart,
          kind: a.kind,
          reason: a.reason,
          planJson: a.planJson,
          status: a.status,
        })),
      };
    },
  }),

  saveReadiness: defineAction({
    description:
      "Logs how today feels before training: fresh, okay, or wrecked. Wrecked pulls the day's suggested loads back about 10% and drops a set per lift; fresh and okay train as planned.",
    request: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      readiness: z.enum(["fresh", "okay", "wrecked"]),
      note: z.string().trim().max(200),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.readinessLogs)
        .where(eq(schema.readinessLogs.date, args.date));
      const values = {
        date: args.date,
        readiness: args.readiness,
        note: args.note,
        updatedAt: new Date(),
      };
      if (existing[0]) {
        await db
          .update(schema.readinessLogs)
          .set(values)
          .where(eq(schema.readinessLogs.date, args.date));
      } else {
        await db.insert(schema.readinessLogs).values({ ...values, createdAt: new Date() });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveExerciseRpe: defineAction({
    description:
      "Logs RPE (1–10, how hard the exercise felt) for one exercise in a session. RPE 7 or less at the top of the rep range is what lets the next session add load; RPE 9–10 holds or backs the load off.",
    request: z.object({
      ...sessionArgs,
      slotId: z.string().min(1).max(80),
      exerciseName: z.string().min(1).max(120),
      rpe: z.number().int().min(1).max(10),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const session = await ensureSession(ctx, args);
      const existing = await db
        .select()
        .from(schema.exerciseRpe)
        .where(eq(schema.exerciseRpe.sessionId, session.id));
      const found = existing.find((r) => r.slotId === args.slotId);
      const values = {
        sessionId: session.id,
        slotId: args.slotId,
        exerciseName: args.exerciseName,
        rpe: args.rpe,
        updatedAt: new Date(),
      };
      if (found) {
        await db
          .update(schema.exerciseRpe)
          .set(values)
          .where(eq(schema.exerciseRpe.id, found.id));
      } else {
        await db.insert(schema.exerciseRpe).values({ ...values, createdAt: new Date() });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveFitnessTest: defineAction({
    description:
      "Logs a fitness test result: 5K run time (seconds), bench / squat / deadlift 5RM (lb), ankle dorsiflexion knee-to-wall (cm), or single-leg balance (sec). The first result per kind is the baseline; re-test every 4–6 weeks and the change vs baseline sets the next block.",
    request: z.object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      kind: z.enum([
        "run-5k",
        "bench-5rm",
        "squat-5rm",
        "deadlift-5rm",
        "ankle-dorsiflexion",
        "single-leg-balance",
      ]),
      value: z.number().min(0).max(100000),
      unit: z.string().trim().max(20),
      note: z.string().trim().max(200),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.insert(schema.fitnessTests).values({
        date: args.date,
        kind: args.kind,
        value: args.value,
        unit: args.unit,
        note: args.note,
      });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createWeekAdjustment: defineAction({
    description:
      "Stores a life-happens revised week (missed, sick, sore, or travelled) for the given Sun–Sat week, with the plan the client built from the week's sessions. Applying a plan that moves a session uses swapDays for the actual move; this action only stores the plan so it survives reloads.",
    request: z.object({
      weekStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      kind: z.enum(["missed", "sick", "sore", "travelled"]),
      reason: z.string().trim().max(300),
      planJson: z.string().max(8000),
    }),
    response: z.object({ ok: z.literal(true), id: z.number() }),
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const inserted = await db
        .insert(schema.weekAdjustments)
        .values({
          weekStart: args.weekStart,
          kind: args.kind,
          reason: args.reason,
          planJson: args.planJson,
          status: "active",
        })
        .returning();
      const row = inserted[0];
      if (!row) throw new Error("Could not save the adjustment.");
      ctx.invalidateQueries();
      return { ok: true as const, id: row.id };
    },
  }),

  updateWeekAdjustment: defineAction({
    description:
      "Marks a life-happens week adjustment active, completed, or dismissed. Dismissing returns the week to the plan as written.",
    request: z.object({
      id: z.number().int().positive(),
      status: z.enum(["active", "completed", "dismissed"]),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db
        .update(schema.weekAdjustments)
        .set({ status: args.status, updatedAt: new Date() })
        .where(eq(schema.weekAdjustments.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
