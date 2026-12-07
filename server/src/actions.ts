// Actions for the Workout Tracker.
//
// The program template (exercises, superset blocks, weekly progression)
// lives in the client; the server stores only what the user records:
// the program start date, one session row per trained date, per-exercise
// set logs (including exercise swaps), checklist items (core,
// conditioning, knee strength for skiing), and adhoc exercises
// logged outside the program (a bike ride, a hike, an extra lift).

import { defineAction, z, type ActionsModule, type Ctx } from "@hatch/space-sdk";
import { asc, eq } from "drizzle-orm";
import * as schema from "./schema";

const DEFAULT_START_DATE = "2026-11-30"; // Monday, per the agreed plan.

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
  week: z.number().int().min(1).max(12),
  cycle: z.number().int().min(1).max(99),
  dayIndex: z.number().int().min(0).max(6),
  title: z.string().min(1).max(120),
};

async function ensureSettings(ctx: Ctx): Promise<string> {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.settings);
  const existing = rows[0];
  if (existing) return existing.startDate;
  await db.insert(schema.settings).values({ id: 1, startDate: DEFAULT_START_DATE });
  return DEFAULT_START_DATE;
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
// A swap exchanges what runs on two dates — in the same Mon–Sun week
// or across weeks. The effective assignment for a date is its stored
// row, or its own calendar weekday when no row exists. Assignments
// 0–4 are a week's training templates (Mon press, Tue run, Wed squat,
// Thu run, Fri deadlift); 5–6 mean a rest day. Because a swap only ever
// exchanges two dates' assignments, no session is ever dropped or
// duplicated: the program keeps exactly 3 strength days per week on
// average across the weeks involved. A session that slips past Sunday
// rolls over by swapping with a day in the following week (often its
// rest day), and a sore following Monday can swap with a day in its
// own week or a later one.

function calendarDayIndex(dateKey: string): number {
  const [y = 2026, m = 1, d = 1] = dateKey.split("-").map(Number);
  return (new Date(y, m - 1, d).getDay() + 6) % 7; // Monday = 0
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

export const Actions = {
  getState: defineAction({
    description:
      "Returns the program start date, every logged workout session with its exercise set logs and checklist items, day-swap assignments, and adhoc exercises logged outside the program.",
    request: z.object({}),
    response: z.object({
      startDate: z.string(),
      sessions: z.array(sessionShape),
      assignments: z.array(
        z.object({ date: z.string(), dayIndex: z.number() }),
      ),
      adhoc: z.array(adhocShape),
    }),
    async handler(ctx) {
      const startDate = await ensureSettings(ctx);
      const sessions = await loadSessions(ctx);
      const assignments = await loadAssignments(ctx);
      const adhoc = await loadAdhoc(ctx);
      return { startDate, sessions, assignments, adhoc };
    },
  }),

  swapDays: defineAction({
    description:
      "Exchanges what runs on two dates, in the same week or across weeks (a day swap or a rollover: the sessions exchange dates, nothing is dropped or duplicated, so the program keeps its 3 strength days per week across the weeks involved; a training day can swap with a Saturday or Sunday rest day, in its own week or the next, to move the session there). Also retitles any sessions already logged on those dates.",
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
      "Clears day swaps for the given dates (one Mon–Sun week, plus any cross-week swap counterparts in other weeks so an exchange is never half-undone), returning each date to its own calendar day, and retitles any logged sessions on those dates back to their own day.",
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
    description: "Sets the Monday the 12-week program cycle starts on.",
    request: z.object({
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await ensureSettings(ctx);
      await db
        .update(schema.settings)
        .set({ startDate: args.startDate })
        .where(eq(schema.settings.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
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
