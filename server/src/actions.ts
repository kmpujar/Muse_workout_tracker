// Actions for the Workout Tracker.
//
// The program template (exercises, superset blocks, weekly progression)
// lives in the client; the server stores what the user records (the
// program start date and goal-block length, one session row per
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

const DEFAULT_START_DATE = "2026-12-06"; // Sunday — weeks run Sun–Sat.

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
  await db.insert(schema.settings).values({ id: 1, startDate: DEFAULT_START_DATE });
  return { startDate: DEFAULT_START_DATE, blockLength: 12, programVersion: 2 };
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
// row, or its own calendar weekday when no row exists. Assignments
// 0–4 are a week's training templates (Mon press, Tue run, Wed squat,
// Thu run, Fri deadlift), shown in a Sunday-first week; 5–6 mean a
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
  if (dayIndex === calendarDayIndex(date)) {
    // Back to its own calendar day — no row needed.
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
      "Returns the program start date, goal-block length, and program design version (1 previous, 2 research-aligned), every logged workout session with its exercise set logs and checklist items, day-swap assignments, and adhoc exercises logged outside the program.",
    request: z.object({}),
    response: z.object({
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
      const sessions = await loadSessions(ctx);
      const assignments = await loadAssignments(ctx);
      const adhoc = await loadAdhoc(ctx);
      return { startDate, blockLength, programVersion, sessions, assignments, adhoc };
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
        rows.find((r) => r.date === dateA)?.dayIndex ?? calendarDayIndex(dateA);
      const effB =
        rows.find((r) => r.date === dateB)?.dayIndex ?? calendarDayIndex(dateB);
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
      "Clears day swaps for the given dates (one Sun–Sat week, plus any cross-week swap counterparts in other weeks so an exchange is never half-undone), returning each date to its own calendar day, and retitles any logged sessions on those dates back to their own day.",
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
      "Returns the stored comprehensive exercise list with muscle-group tags and where each exercise occurs, plus a body-part audit computed from the stored rows (direct days and fractional sets per week in representative Build weeks, and which contexts each muscle appears in).",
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
} satisfies ActionsModule;
