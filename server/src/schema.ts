import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  startDate: text("start_date").notNull(),
});

export const sessions = sqliteTable("sessions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(),
  week: integer("week").notNull(),
  cycle: integer("cycle").notNull(),
  dayIndex: integer("day_index").notNull(),
  title: text("title").notNull(),
  status: text("status", { enum: ["in_progress", "completed"] })
    .notNull()
    .default("in_progress"),
  kneePain: integer("knee_pain"),
  notes: text("notes").notNull().default(""),
  completedAt: integer("completed_at", { mode: "timestamp_ms" }),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const exerciseLogs = sqliteTable("exercise_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  slotId: text("slot_id").notNull(),
  name: text("name").notNull(),
  swappedFrom: text("swapped_from"),
  setsData: text("sets_data").notNull().default("[]"),
  note: text("note").notNull().default(""),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});

export const checkItems = sqliteTable("check_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sessionId: integer("session_id")
    .notNull()
    .references(() => sessions.id, { onDelete: "cascade" }),
  itemId: text("item_id").notNull(),
  label: text("label").notNull(),
  done: integer("done").notNull().default(0),
});

// Day swaps: when two days in the same Mon–Sun week are exchanged
// (e.g. a bike ride replaces Monday's strength session, so the strength
// session moves to the other day — or a missed Monday session moves to
// Saturday and Monday becomes a rest day), the row for a date records
// what actually runs on that date: 0–4 are the week's training
// templates, 5–6 mean a rest day. No row means the date runs its own
// calendar day. A swap only exchanges two dates' assignments, so the
// week always keeps exactly 3 strength days and 2 rest days.
export const dayAssignments = sqliteTable("day_assignments", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull().unique(),
  dayIndex: integer("day_index").notNull(),
});

// Adhoc exercises: anything done outside the program (a bike ride, a
// hike, an extra lift), logged against a date. Deliberately separate
// from sessions/exercise_logs so an adhoc entry works on rest days and
// days before the program start, and never feeds session completion,
// volume, or bests. `detail` is free-form ("20 mi", "3 × 10 @ 50 lb",
// "45 min") because adhoc work has no single unit.
export const adhocExercises = sqliteTable("adhoc_exercises", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  date: text("date").notNull(),
  name: text("name").notNull(),
  detail: text("detail").notNull().default(""),
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .$defaultFn(() => new Date()),
});
